package com.stationery.shop.payment;

import com.stationery.shop.coupon.CouponService;
import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.OrderItem;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.OrderStatusLog;
import com.stationery.shop.entity.PaymentMethod;
import com.stationery.shop.entity.PaymentStatus;
import com.stationery.shop.repository.OrderRepository;
import com.stationery.shop.repository.OrderStatusLogRepository;
import com.stationery.shop.repository.ProductRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Don VNPAY da tru kho nhung khach bo do khong thanh toan -> sau app.vnpay.hold-minutes tu dong huy va hoan kho.
 * Link thanh toan het han truoc do (expire-minutes < hold-minutes) nen khong con tien ve sau khi huy.
 */
@Component
public class PaymentExpiryJob {

    private static final Logger log = LoggerFactory.getLogger(PaymentExpiryJob.class);

    private final VnPayProperties props;
    private final OrderRepository orders;
    private final ProductRepository products;
    private final OrderStatusLogRepository statusLogs;
    private final CouponService coupons;
    private final TransactionTemplate tx;

    public PaymentExpiryJob(VnPayProperties props, OrderRepository orders, ProductRepository products,
                            OrderStatusLogRepository statusLogs, CouponService coupons,
                            PlatformTransactionManager txManager) {
        this.props = props;
        this.orders = orders;
        this.products = products;
        this.statusLogs = statusLogs;
        this.coupons = coupons;
        this.tx = new TransactionTemplate(txManager);
    }

    @Scheduled(fixedDelayString = "${app.vnpay.expiry-check-ms:300000}", initialDelay = 60_000)
    public void cancelExpiredOrders() {
        LocalDateTime before = LocalDateTime.now().minusMinutes(props.holdMinutes());
        List<Long> ids = orders.findIdsAwaitingPayment(PaymentMethod.VNPAY.name(), PaymentStatus.UNPAID,
                OrderStatus.PENDING, before);
        for (Long id : ids) {
            try {
                tx.executeWithoutResult(s -> cancelIfStillUnpaid(id));
            } catch (RuntimeException e) {
                log.warn("Khong tu huy duoc don {}: {}", id, e.getMessage());
            }
        }
    }

    private void cancelIfStillUnpaid(Long id) {
        Order order = orders.findForUpdateById(id).orElse(null);
        // Kiem tra lai sau khi khoa: co the vua thanh toan xong
        if (order == null || order.getPaymentStatus() != PaymentStatus.UNPAID
                || order.getOrderStatus() != OrderStatus.PENDING) {
            return;
        }
        for (OrderItem item : order.getItems()) {
            products.increaseStock(item.getProduct().getId(), item.getQuantity());
        }
        order.setOrderStatus(OrderStatus.CANCELLED);
        coupons.releaseForOrder(order);

        OrderStatusLog entry = new OrderStatusLog();
        entry.setOrder(order);
        entry.setFromStatus(OrderStatus.PENDING);
        entry.setToStatus(OrderStatus.CANCELLED);
        entry.setNote("Hệ thống tự hủy: quá hạn thanh toán VNPay");
        entry.setCustomerMessage("Đơn hàng đã bị hủy do chưa thanh toán VNPay trong thời gian quy định.");
        statusLogs.save(entry);
        log.info("Tu huy don {} (qua han thanh toan VNPay)", order.getOrderCode());
    }
}
