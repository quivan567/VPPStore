package com.stationery.shop.payment;

import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.PaymentMethod;
import com.stationery.shop.entity.PaymentStatus;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Instant;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;

/**
 * Cau hinh VNPay (app.vnpay.* trong application.properties, gia tri that dat trong backend/.env).
 * Dang ky tai khoan sandbox: https://sandbox.vnpayment.vn/devreg/ -> nhan vnp_TmnCode + vnp_HashSecret qua email.
 *
 * @param tmnCode        ma website (vnp_TmnCode)
 * @param hashSecret     chuoi bi mat ky HMAC-SHA512 (vnp_HashSecret) - KHONG commit
 * @param payUrl         cong thanh toan (sandbox: https://sandbox.vnpayment.vn/paymentv2/vpcpay.html)
 * @param returnUrl      trang FE ma VNPay chuyen nguoi dung ve sau khi thanh toan
 * @param expireMinutes  link thanh toan het han sau so phut nay
 * @param holdMinutes    don VNPAY chua thanh toan qua so phut nay se tu dong huy + hoan kho
 */
@ConfigurationProperties("app.vnpay")
public record VnPayProperties(String tmnCode, String hashSecret, String payUrl, String returnUrl,
                              int expireMinutes, int holdMinutes) {

    private static final int STANDARD_HOLD_MINUTES = 24 * 60;

    public VnPayProperties {
        if (payUrl == null || payUrl.isBlank()) {
            payUrl = "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html";
        }
        if (returnUrl == null || returnUrl.isBlank()) {
            returnUrl = "http://localhost:5173/payment/vnpay-return";
        }
        if (expireMinutes <= 0) {
            expireMinutes = 15;
        }
        if (holdMinutes <= 0) {
            holdMinutes = STANDARD_HOLD_MINUTES;
        }
    }

    /** Chua dien TMN code / hash secret thi tat VNPay, chi cho dat COD. */
    public boolean enabled() {
        return tmnCode != null && !tmnCode.isBlank() && hashSecret != null && !hashSecret.isBlank();
    }

    public static boolean awaitingPayment(Order order) {
        return PaymentMethod.VNPAY.name().equals(order.getPaymentMethod())
                && order.getPaymentStatus() == PaymentStatus.UNPAID
                && order.getOrderStatus() == OrderStatus.PENDING;
    }

    public Instant paymentDeadline(Order order) {
        return order.getPaymentDeadline() != null ? order.getPaymentDeadline() : legacyPaymentDeadline(order);
    }

    public Instant newPaymentDeadline(Order order) {
        return placedAt(order).plus(holdMinutes, ChronoUnit.MINUTES);
    }

    static Instant legacyPaymentDeadline(Order order) {
        return placedAt(order).plus(STANDARD_HOLD_MINUTES, ChronoUnit.MINUTES);
    }

    private static Instant placedAt(Order order) {
        return order.getOrderDate().atZone(ZoneId.systemDefault()).toInstant();
    }
}
