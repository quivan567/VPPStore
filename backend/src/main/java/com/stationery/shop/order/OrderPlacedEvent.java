package com.stationery.shop.order;

import java.math.BigDecimal;

/**
 * Phat ra sau khi dat hang THANH CONG (Checkout da luu DB). MailListener lang nghe de gui email xac nhan.
 * Nguoi lam Checkout chi can goi (trong cung @Transactional cua checkout):
 * <pre>
 *   events.publishEvent(new OrderPlacedEvent(order.getId(), order.getOrderCode(),
 *           user.getEmail(), order.getRecipientName(), order.getTotalAmount()));
 * </pre>
 * Email chi duoc gui SAU KHI transaction commit thanh cong (rollback thi khong gui).
 */
public record OrderPlacedEvent(Long orderId, String orderCode, String email, String recipientName, BigDecimal totalAmount,
                               String paymentMethod) {

    /** Giu tuong thich code cu: mac dinh COD. */
    public OrderPlacedEvent(Long orderId, String orderCode, String email, String recipientName, BigDecimal totalAmount) {
        this(orderId, orderCode, email, recipientName, totalAmount, "COD");
    }
}
