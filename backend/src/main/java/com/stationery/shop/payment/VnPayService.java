package com.stationery.shop.payment;

import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.PaymentMethod;
import com.stationery.shop.entity.PaymentStatus;
import com.stationery.shop.entity.PaymentTransaction;
import com.stationery.shop.notification.NotificationService;
import com.stationery.shop.payment.PaymentDtos.CreatePaymentResponse;
import com.stationery.shop.payment.PaymentDtos.IpnResponse;
import com.stationery.shop.payment.PaymentDtos.PaymentResult;
import com.stationery.shop.repository.OrderRepository;
import com.stationery.shop.repository.PaymentTransactionRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.Map;

/**
 * Thanh toan VNPay (sandbox, API v2.1.0).
 * <ol>
 *   <li>Khach dat don VNPAY (OrderService.checkout) -> don PENDING + UNPAID, da tru kho.</li>
 *   <li>FE goi {@link #createPaymentUrl} -> nhan URL co chu ky -> chuyen trinh duyet sang VNPay.</li>
 *   <li>VNPay goi IPN (server-to-server) va chuyen khach ve returnUrl. Ca 2 deu vao {@link #process}:
 *       kiem tra chu ky + so tien, cap nhat giao dich/don. Xu ly idempotent (chi cap nhat 1 lan).</li>
 * </ol>
 * Chay local thi VNPay khong goi duoc IPN vao localhost, nen trang return cung cap nhat don
 * (an toan vi du lieu da duoc kiem chu ky HMAC).
 */
@Service
public class VnPayService {

    private static final Logger log = LoggerFactory.getLogger(VnPayService.class);
    private static final ZoneId VN = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter VNP_DATE = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    /** Con it hon so phut nay truoc han giu don thi khong tao link nua (khong kip thanh toan). */
    private static final int MIN_PAY_MINUTES = 2;

    private final VnPayProperties props;
    private final OrderRepository orders;
    private final PaymentTransactionRepository transactions;
    private final CurrentUser currentUser;
    private final NotificationService notifications;

    public VnPayService(VnPayProperties props, OrderRepository orders, PaymentTransactionRepository transactions,
                        CurrentUser currentUser, NotificationService notifications) {
        this.props = props;
        this.orders = orders;
        this.transactions = transactions;
        this.currentUser = currentUser;
        this.notifications = notifications;
    }

    public boolean enabled() {
        return props.enabled();
    }

    /** Tao link thanh toan cho don VNPAY chua thanh toan cua chinh khach dang dang nhap (dung ca cho "thanh toan lai"). */
    @Transactional
    public CreatePaymentResponse createPaymentUrl(Long orderId, String clientIp) {
        if (!props.enabled()) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Cửa hàng chưa cấu hình thanh toán VNPay");
        }
        if (orderId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Thiếu mã đơn hàng");
        }
        Long userId = currentUser.requireId();
        // Khoa dong don truoc khi kiem tra: tranh chay chong voi job tu huy / admin huy don
        Order order = orders.findForUpdateById(orderId)
                .filter(o -> o.getUser().getId().equals(userId))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));

        if (!PaymentMethod.VNPAY.name().equals(order.getPaymentMethod())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Đơn hàng này không chọn thanh toán VNPay");
        }
        if (order.getPaymentStatus() == PaymentStatus.PAID) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Đơn hàng đã được thanh toán");
        }
        if (order.getOrderStatus() != OrderStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Đơn hàng không còn ở trạng thái chờ thanh toán");
        }
        ZonedDateTime now = ZonedDateTime.now(VN);
        // Han giu don (orderDate luu theo gio may chu) -> link khong duoc song lau hon han nay,
        // neu khong khach co the tra tien sau khi job da huy don + hoan kho ("Thanh toan lai" sat han)
        ZonedDateTime holdDeadline = order.getOrderDate().plusMinutes(props.holdMinutes())
                .atZone(ZoneId.systemDefault()).withZoneSameInstant(VN);
        ZonedDateTime expireAt = now.plusMinutes(props.expireMinutes());
        if (expireAt.isAfter(holdDeadline)) {
            expireAt = holdDeadline;
        }
        if (expireAt.isBefore(now.plusMinutes(MIN_PAY_MINUTES))) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Đơn hàng đã quá hạn thanh toán");
        }

        // Chi gom chu so: duy nhat nho millis + id don
        String txnRef = "%d%06d".formatted(System.currentTimeMillis(), order.getId());

        PaymentTransaction tx = new PaymentTransaction();
        tx.setOrder(order);
        tx.setTxnRef(txnRef);
        tx.setAmount(order.getTotalAmount());
        transactions.save(tx);

        Map<String, String> params = new HashMap<>();
        params.put("vnp_Version", "2.1.0");
        params.put("vnp_Command", "pay");
        params.put("vnp_TmnCode", props.tmnCode());
        params.put("vnp_Amount", toVnpAmount(order.getTotalAmount()));
        params.put("vnp_CurrCode", "VND");
        params.put("vnp_TxnRef", txnRef);
        params.put("vnp_OrderInfo", "Thanh toan don hang " + order.getOrderCode()); // khong dau theo yeu cau VNPay
        params.put("vnp_OrderType", "other");
        params.put("vnp_Locale", "vn");
        params.put("vnp_ReturnUrl", props.returnUrl());
        params.put("vnp_IpAddr", clientIp);
        params.put("vnp_CreateDate", now.format(VNP_DATE));
        params.put("vnp_ExpireDate", expireAt.format(VNP_DATE));

        String query = VnPaySigner.canonicalQuery(params);
        String hash = VnPaySigner.hmacSha512(props.hashSecret(), query);
        return new CreatePaymentResponse(props.payUrl() + "?" + query + "&vnp_SecureHash=" + hash, txnRef);
    }

    /** Khach quay ve tu VNPay (FE chuyen tiep nguyen query string). */
    @Transactional
    public PaymentResult handleReturn(Map<String, String> params) {
        return process(params).result();
    }

    /** VNPay goi server-to-server. Luon tra 200 voi RspCode theo tai lieu VNPay. */
    @Transactional
    public IpnResponse handleIpn(Map<String, String> params) {
        Outcome o = process(params);
        return new IpnResponse(o.rspCode(), o.rspMessage());
    }

    private record Outcome(String rspCode, String rspMessage, PaymentResult result) {
    }

    private Outcome process(Map<String, String> params) {
        if (!props.enabled() || !VnPaySigner.verify(props.hashSecret(), params)) {
            log.warn("VNPay: sai chu ky, txnRef={}", params.get("vnp_TxnRef"));
            return new Outcome("97", "Invalid signature",
                    new PaymentResult(false, null, null, "97", "Chữ ký không hợp lệ, giao dịch không được ghi nhận"));
        }

        String txnRef = params.get("vnp_TxnRef");
        String responseCode = params.getOrDefault("vnp_ResponseCode", "");
        String txnStatus = params.getOrDefault("vnp_TransactionStatus", "");

        PaymentTransaction tx = txnRef == null ? null : transactions.findForUpdate(txnRef).orElse(null);
        if (tx == null) {
            return new Outcome("01", "Order not found",
                    new PaymentResult(false, null, null, "01", "Không tìm thấy giao dịch"));
        }
        // Khoa ca dong don: tranh chay chong voi job tu huy don qua han
        Order order = orders.findForUpdateById(tx.getOrder().getId()).orElseThrow();

        if (!toVnpAmount(tx.getAmount()).equals(params.get("vnp_Amount"))) {
            log.warn("VNPay: sai so tien, txnRef={}, nhan={}", txnRef, params.get("vnp_Amount"));
            return new Outcome("04", "Invalid amount",
                    new PaymentResult(false, order.getId(), order.getOrderCode(), "04", "Số tiền thanh toán không khớp"));
        }

        if (tx.getStatus() != PaymentTransaction.Status.PENDING) {
            // Da xu ly (IPN den truoc trang return hoac nguoc lai) -> chi bao lai ket qua
            boolean ok = tx.getStatus() == PaymentTransaction.Status.SUCCESS;
            return new Outcome("02", "Order already confirmed",
                    new PaymentResult(ok, order.getId(), order.getOrderCode(), tx.getResponseCode(),
                            message(tx.getResponseCode())));
        }

        tx.setResponseCode(responseCode);
        tx.setTransactionStatus(txnStatus);
        tx.setProviderTxnNo(params.get("vnp_TransactionNo"));
        tx.setBankCode(params.get("vnp_BankCode"));
        tx.setCardType(params.get("vnp_CardType"));
        tx.setPayDate(params.get("vnp_PayDate"));

        boolean success = "00".equals(responseCode) && "00".equals(txnStatus);
        if (success) {
            tx.setStatus(PaymentTransaction.Status.SUCCESS);
            boolean firstPaid = order.getPaymentStatus() != PaymentStatus.PAID;
            if (!firstPaid) {
                // Khach mo 2 link va tra ca 2 -> don da PAID tu giao dich khac, can hoan tien lan nay
                log.warn("VNPay: don {} da thanh toan truoc do, nhan them thanh toan trung (txnRef={}) - can hoan tien",
                        order.getOrderCode(), txnRef);
            }
            order.setPaymentStatus(PaymentStatus.PAID);
            if (order.getOrderStatus() == OrderStatus.CANCELLED) {
                // Hiem: tien ve sau khi don da bi huy -> admin can hoan tien thu cong
                log.warn("VNPay: don {} da huy nhung nhan duoc thanh toan (txnRef={}) - can hoan tien",
                        order.getOrderCode(), txnRef);
            }
            if (firstPaid) {
                notifications.notifyPaymentSuccess(order);
            }
        } else {
            tx.setStatus(PaymentTransaction.Status.FAILED);
        }
        return new Outcome("00", "Confirm Success",
                new PaymentResult(success, order.getId(), order.getOrderCode(), responseCode, message(responseCode)));
    }

    /** VNPay tinh tien theo don vi 1/100 dong: 125000 VND -> "12500000". */
    static String toVnpAmount(BigDecimal amount) {
        return amount.multiply(BigDecimal.valueOf(100)).setScale(0, java.math.RoundingMode.HALF_UP).toPlainString();
    }

    /** Thong diep tieng Viet cho ma vnp_ResponseCode pho bien. */
    static String message(String code) {
        if (code == null) {
            return "Giao dịch không thành công";
        }
        return switch (code) {
            case "00" -> "Thanh toán thành công";
            case "07" -> "Giao dịch bị nghi ngờ gian lận, vui lòng liên hệ ngân hàng";
            case "09" -> "Thẻ/Tài khoản chưa đăng ký dịch vụ Internet Banking";
            case "10" -> "Xác thực thông tin thẻ/tài khoản sai quá 3 lần";
            case "11" -> "Đã hết thời gian chờ thanh toán";
            case "12" -> "Thẻ/Tài khoản đang bị khóa";
            case "13" -> "Nhập sai mật khẩu xác thực giao dịch (OTP)";
            case "24" -> "Bạn đã hủy giao dịch";
            case "51" -> "Tài khoản không đủ số dư";
            case "65" -> "Tài khoản đã vượt quá hạn mức giao dịch trong ngày";
            case "75" -> "Ngân hàng thanh toán đang bảo trì";
            case "79" -> "Nhập sai mật khẩu thanh toán quá số lần quy định";
            default -> "Giao dịch không thành công (mã " + code + ")";
        };
    }
}
