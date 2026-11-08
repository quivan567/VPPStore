package com.stationery.shop.dto;

import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.OrderItem;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.PaymentStatus;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Don hang tra ve cho frontend (dung chung cho Dashboard, Checkout, lich su don, Admin don hang).
 * customerName/customerEmail chi co y nghia o API admin (withCustomer = true), ngoai ra la null.
 * Phai goi trong transaction (doc user + items lazy).
 */
public record OrderDto(Long id, String orderCode, Long userId, String recipientName, String phone,
                       String shippingAddress, String note, LocalDateTime orderDate, BigDecimal totalAmount,
                       String paymentMethod, PaymentStatus paymentStatus, OrderStatus orderStatus,
                       int totalQuantity, List<Item> items, String customerName, String customerEmail) {

    public record Item(Long id, Long productId, String productName, BigDecimal unitPrice, int quantity,
                       BigDecimal subtotal) {

        public static Item from(OrderItem i) {
            return new Item(i.getId(), i.getProduct().getId(), i.getProductName(), i.getUnitPrice(),
                    i.getQuantity(), i.getSubtotal());
        }
    }

    public static OrderDto from(Order o, boolean withCustomer) {
        List<Item> items = o.getItems().stream().map(Item::from).toList();
        return new OrderDto(o.getId(), o.getOrderCode(), o.getUser().getId(), o.getRecipientName(), o.getPhone(),
                o.getShippingAddress(), o.getNote(), o.getOrderDate(), o.getTotalAmount(), o.getPaymentMethod(),
                o.getPaymentStatus(), o.getOrderStatus(), items.stream().mapToInt(Item::quantity).sum(), items,
                withCustomer ? o.getUser().getFullName() : null,
                withCustomer ? o.getUser().getEmail() : null);
    }
}
