package com.stationery.shop.payment;

import com.stationery.shop.coupon.CouponService;
import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.OrderItem;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.PaymentStatus;
import com.stationery.shop.entity.Product;
import com.stationery.shop.repository.OrderRepository;
import com.stationery.shop.repository.OrderStatusLogRepository;
import com.stationery.shop.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.SimpleTransactionStatus;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentExpiryJobTest {
    @Mock OrderRepository orders;
    @Mock ProductRepository products;
    @Mock OrderStatusLogRepository statusLogs;
    @Mock CouponService coupons;
    @Mock PlatformTransactionManager transactionManager;

    private final VnPayProperties properties = new VnPayProperties(null, null, null, null, 15, 0);
    private PaymentExpiryJob job;

    @BeforeEach
    void setUp() {
        job = new PaymentExpiryJob(properties, orders, products, statusLogs, coupons, transactionManager);
    }

    @Test
    void expiresAfter24HoursAndRestoresStockOnlyOnce() {
        Order order = orderPlacedHoursAgo(25);
        Product product = new Product();
        product.setId(20L);
        OrderItem item = new OrderItem();
        item.setProduct(product);
        item.setQuantity(2);
        order.getItems().add(item);
        stubCandidate(order);

        assertEquals(Duration.ofHours(24), Duration.between(
                order.getOrderDate().atZone(ZoneId.systemDefault()).toInstant(), properties.paymentDeadline(order)));
        job.cancelExpiredOrders();
        job.cancelExpiredOrders();

        assertEquals(OrderStatus.CANCELLED, order.getOrderStatus());
        verify(products, times(1)).increaseStock(20L, 2);
        verify(coupons, times(1)).releaseForOrder(order);
        verify(statusLogs, times(1)).save(any());
    }

    @Test
    void rechecksDeadlineAfterLockingTheOrder() {
        Order order = orderPlacedHoursAgo(23);
        stubCandidate(order);
        job.cancelExpiredOrders();

        assertEquals(OrderStatus.PENDING, order.getOrderStatus());
        verifyNoInteractions(products, coupons, statusLogs);
    }

    @Test
    void preservesAnOrderPaidWhileTheJobWasWaitingForItsLock() {
        Order order = orderPlacedHoursAgo(25);
        order.setPaymentStatus(PaymentStatus.PAID);
        stubCandidate(order);
        job.cancelExpiredOrders();

        assertEquals(OrderStatus.PENDING, order.getOrderStatus());
        verifyNoInteractions(products, coupons, statusLogs);
    }

    @Test
    void aNewHoldSettingAppliesOnlyToNewOrders() {
        Order oldOrder = orderPlacedHoursAgo(3);
        oldOrder.setPaymentDeadline(properties.newPaymentDeadline(oldOrder));
        VnPayProperties shorterHold = new VnPayProperties(null, null, null, null, 15, 60);
        job = new PaymentExpiryJob(shorterHold, orders, products, statusLogs, coupons, transactionManager);
        stubCandidate(oldOrder);

        assertEquals(oldOrder.getPaymentDeadline(), shorterHold.paymentDeadline(oldOrder));
        assertEquals(Duration.ofHours(23),
                Duration.between(shorterHold.newPaymentDeadline(oldOrder), shorterHold.paymentDeadline(oldOrder)));
        job.cancelExpiredOrders();

        assertEquals(OrderStatus.PENDING, oldOrder.getOrderStatus());
        verifyNoInteractions(products, coupons, statusLogs);
    }

    private void stubCandidate(Order order) {
        when(orders.findIdsAwaitingPayment(eq("VNPAY"), eq(PaymentStatus.UNPAID), eq(OrderStatus.PENDING), any()))
                .thenReturn(List.of(order.getId()));
        when(orders.findForUpdateById(order.getId())).thenReturn(Optional.of(order));
        when(transactionManager.getTransaction(any())).thenAnswer(invocation -> new SimpleTransactionStatus());
    }

    private static Order orderPlacedHoursAgo(long hours) {
        Order order = new Order();
        order.setId(1L);
        order.setOrderDate(LocalDateTime.now().minusHours(hours));
        order.setPaymentMethod("VNPAY");
        return order;
    }
}
