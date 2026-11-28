package com.stationery.shop.order;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Body cua POST /api/orders/checkout. Quy tac validate khop voi CheckoutPage o frontend.
 * Truong paymentMethod FE gui len bi bo qua (chi ho tro COD).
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
        String note) {
}
