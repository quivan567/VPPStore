package com.stationery.shop.dto;

import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.OrderItem;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.OrderStatusLog;
import com.stationery.shop.entity.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Don hang tra ve cho frontend (dung chung cho Dashboard, Checkout, lich su don, Admin don hang).
 * customerName/customerEmail chi co y nghia o API admin (withCustomer = true), ngoai ra la null.
 * statusHistory chi co khi admin xem chi tiet. Phai goi trong transaction (doc user + items lazy).
 */
public record OrderDto(Long id, String orderCode, Long userId, String recipientName, String phone,
                       String shippingAddress, String note, LocalDateTime orderDate, BigDecimal totalAmount,
                       String paymentMethod, PaymentStatus paymentStatus, OrderStatus orderStatus,
                       int totalQuantity, List<Item> items, String customerName, String customerEmail,
                       List<StatusLog> statusHistory, String couponCode, BigDecimal discountAmount,
                       Instant paymentDeadline) {

    public record Item(Long id, Long productId, String productName, String imageUrl, BigDecimal unitPrice,
                       int quantity, BigDecimal subtotal) {

        public static Item from(OrderItem i) {
            String image = null;
            try {
                if (i.getProduct() != null) {
                    image = i.getProduct().getImageUrl();
                }
            } catch (Exception ignored) {
                // product co the chua duoc fetch
            }
            return new Item(i.getId(), i.getProduct().getId(), i.getProductName(), image, i.getUnitPrice(),
                    i.getQuantity(), i.getSubtotal());
        }
    }

    public record StatusLog(Long id, OrderStatus fromStatus, OrderStatus toStatus, String note,
                            String customerMessage, String staffName, LocalDateTime createdAt) {

        public static StatusLog from(OrderStatusLog log) {
            String staff = log.getChangedBy() != null ? log.getChangedBy().getFullName() : null;
            return new StatusLog(log.getId(), log.getFromStatus(), log.getToStatus(), log.getNote(),
                    log.getCustomerMessage(), staff, log.getCreatedAt());
        }
    }

    public static OrderDto from(Order o, boolean withCustomer) {
        return from(o, withCustomer, List.of());
    }

    /** Danh sach admin: khong load items (tranh N+1), totalQuantity = 0. */
    public static OrderDto summary(Order o, boolean withCustomer) {
        return new OrderDto(o.getId(), o.getOrderCode(), o.getUser().getId(), o.getRecipientName(), o.getPhone(),
                o.getShippingAddress(), o.getNote(), o.getOrderDate(), o.getTotalAmount(), o.getPaymentMethod(),
                o.getPaymentStatus(), o.getOrderStatus(), 0, List.of(),
                withCustomer ? o.getUser().getFullName() : null,
                withCustomer ? o.getUser().getEmail() : null,
                List.of(), o.getCouponCode(), o.getDiscountAmount(), null);
    }

    public static OrderDto from(Order o, boolean withCustomer, List<OrderStatusLog> history) {
        return from(o, withCustomer, history, null);
    }

    public static OrderDto forCustomer(Order order, Instant paymentDeadline) {
        return from(order, false, List.of(), paymentDeadline);
    }

    private static OrderDto from(Order o, boolean withCustomer, List<OrderStatusLog> history, Instant paymentDeadline) {
        List<Item> items = o.getItems().stream().map(Item::from).toList();
        List<StatusLog> logs = history == null ? List.of() : history.stream().map(StatusLog::from).toList();
        return new OrderDto(o.getId(), o.getOrderCode(), o.getUser().getId(), o.getRecipientName(), o.getPhone(),
                o.getShippingAddress(), o.getNote(), o.getOrderDate(), o.getTotalAmount(), o.getPaymentMethod(),
                o.getPaymentStatus(), o.getOrderStatus(), items.stream().mapToInt(Item::quantity).sum(), items,
                withCustomer ? o.getUser().getFullName() : null,
                withCustomer ? o.getUser().getEmail() : null,
                logs, o.getCouponCode(), o.getDiscountAmount(), paymentDeadline);
    }
}
