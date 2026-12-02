package com.stationery.shop.order;

import com.stationery.shop.entity.PaymentMethod;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

/**
 * Body cua POST /api/orders/checkout. Quy tac validate khop voi CheckoutPage o frontend.
 * paymentMethod: COD (mac dinh khi bo trong) hoac VNPAY.
 */
public record CheckoutRequest(
        @NotBlank(message = "Vui lòng nhập họ tên người nhận")
        @Size(max = 100, message = "Họ tên người nhận tối đa 100 ký tự")
        String recipientName,

        @NotBlank(message = "Vui lòng nhập số điện thoại")
        @Pattern(regexp = "^\\s*0\\d{9,10}\\s*$", message = "Số điện thoại không hợp lệ (10-11 số, bắt đầu bằng 0)")
        String phone,

        @NotBlank(message = "Vui lòng nhập địa chỉ giao hàng")
        @Size(max = 255, message = "Địa chỉ giao hàng tối đa 255 ký tự")
        String shippingAddress,

        @Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
        String note,

        @Pattern(regexp = "^(COD|VNPAY)$", message = "Phương thức thanh toán không hợp lệ")
        String paymentMethod,

        @Size(max = 30, message = "Mã giảm giá tối đa 30 ký tự")
        String couponCode,

        @PositiveOrZero @Digits(integer = 16, fraction = 0)
        BigDecimal expectedTotal) {

    public CheckoutRequest(String recipientName, String phone, String shippingAddress, String note,
                           String paymentMethod, String couponCode) {
        this(recipientName, phone, shippingAddress, note, paymentMethod, couponCode, null);
    }

    public PaymentMethod resolvedPaymentMethod() {
        return paymentMethod == null ? PaymentMethod.COD : PaymentMethod.valueOf(paymentMethod);
    }
}
