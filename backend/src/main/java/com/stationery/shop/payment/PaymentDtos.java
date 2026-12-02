package com.stationery.shop.payment;

import com.fasterxml.jackson.annotation.JsonProperty;

public final class PaymentDtos {

    private PaymentDtos() {
    }

    /** GET /api/payments/config - FE biet co hien lua chon VNPay hay khong. */
    public record PaymentConfig(boolean vnpayEnabled) {
    }

    /** POST /api/payments/vnpay/create -> FE chuyen trinh duyet sang paymentUrl. */
    public record CreatePaymentRequest(Long orderId) {
    }

    public record CreatePaymentResponse(String paymentUrl, String txnRef) {
    }

    /** Ket qua xu ly du lieu VNPay tra ve (trang return cua FE hien thi). */
    public record PaymentResult(boolean success, Long orderId, String orderCode, String responseCode,
                                String message) {
    }

    /** Phan hoi IPN theo dung dinh dang VNPay yeu cau: {"RspCode":"00","Message":"Confirm Success"}. */
    public record IpnResponse(@JsonProperty("RspCode") String rspCode, @JsonProperty("Message") String message) {
    }
}
