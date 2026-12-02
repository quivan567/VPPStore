package com.stationery.shop.payment;

import com.stationery.shop.payment.PaymentDtos.CreatePaymentRequest;
import com.stationery.shop.payment.PaymentDtos.CreatePaymentResponse;
import com.stationery.shop.payment.PaymentDtos.IpnResponse;
import com.stationery.shop.payment.PaymentDtos.PaymentConfig;
import com.stationery.shop.payment.PaymentDtos.PaymentResult;
import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

/**
 * Thanh toan online.
 * <ul>
 *   <li>GET  /api/payments/config         : cong khai - VNPay co bat khong</li>
 *   <li>POST /api/payments/vnpay/create   : phai dang nhap - tao link thanh toan cho don cua minh</li>
 *   <li>GET  /api/payments/vnpay/return   : cong khai - FE gui lai query string VNPay tra ve</li>
 *   <li>GET  /api/payments/vnpay/ipn      : cong khai - VNPay goi server-to-server (cau hinh URL tren merchant portal)</li>
 * </ul>
 * Endpoint cong khai van an toan vi moi du lieu deu duoc kiem chu ky HMAC-SHA512 bang hashSecret.
 */
@RestController
@RequestMapping("/api/payments")
public class PaymentController {

    private static final Logger log = LoggerFactory.getLogger(PaymentController.class);

    private final VnPayService vnPay;

    public PaymentController(VnPayService vnPay) {
        this.vnPay = vnPay;
    }

    @GetMapping("/config")
    public PaymentConfig config() {
        return new PaymentConfig(vnPay.enabled());
    }

    @PostMapping("/vnpay/create")
    public CreatePaymentResponse create(@RequestBody CreatePaymentRequest body, HttpServletRequest request) {
        return vnPay.createPaymentUrl(body.orderId(), clientIp(request));
    }

    @GetMapping("/vnpay/return")
    public PaymentResult vnpayReturn(@RequestParam Map<String, String> params) {
        return vnPay.handleReturn(params);
    }

    @GetMapping("/vnpay/ipn")
    public IpnResponse vnpayIpn(@RequestParam Map<String, String> params) {
        // Bat loi o ngoai transaction (sau khi da rollback): VNPay can RspCode 99 de goi lai, khong phai HTTP 500
        try {
            return vnPay.handleIpn(params);
        } catch (RuntimeException e) {
            log.error("VNPay IPN loi, txnRef={}", params.get("vnp_TxnRef"), e);
            return new IpnResponse("99", "Unknown error");
        }
    }

    /** IP khach (qua proxy thi lay X-Forwarded-For). VNPay khong nhan IPv6 loopback nen doi ::1 -> 127.0.0.1. */
    private static String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        String ip = forwarded != null && !forwarded.isBlank()
                ? forwarded.split(",")[0].trim()
                : request.getRemoteAddr();
        if (ip == null || ip.isBlank() || ip.contains(":")) {
            return "127.0.0.1";
        }
        return ip;
    }
}
