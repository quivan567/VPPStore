package com.stationery.shop.mail;

import com.stationery.shop.order.OrderPlacedEvent;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.text.NumberFormat;
import java.util.Locale;

/**
 * Gui email HTML. KHONG BAO GIO nem exception ra ngoai: gui that bai chi ghi log de khong anh huong dang ky/dat hang.
 * Chua cau hinh MAIL_USERNAME (backend/.env) thi bo qua viec gui va ghi log.
 */
@Service
public class MailService {

    private static final Logger log = LoggerFactory.getLogger(MailService.class);

    private final JavaMailSender sender;
    private final String username;
    private final String from;
    private final String shopName;
    private final String shopUrl;

    public MailService(JavaMailSender sender,
                       @Value("${spring.mail.username:}") String username,
                       @Value("${app.mail.from:}") String from,
                       @Value("${app.mail.shop-name:VPP Store}") String shopName,
                       @Value("${app.mail.shop-url:http://localhost:5173}") String shopUrl) {
        this.sender = sender;
        this.username = username == null ? "" : username.trim();
        this.from = from == null || from.isBlank() ? this.username : from.trim();
        this.shopName = shopName;
        this.shopUrl = shopUrl;
    }

    private boolean isConfigured() {
        return !username.isBlank();
    }

    /** Gui link dat lai mat khau. false neu chua cau hinh mail hoac SMTP loi. */
    public boolean sendResetLink(String to, String link) {
        String body = """
                <p>Bạn vừa yêu cầu đặt lại mật khẩu tại <b>%s</b>.</p>
                <p><a href="%s" style="display:inline-block;padding:10px 18px;background:#2563eb;color:#fff;border-radius:8px;text-decoration:none">Đặt lại mật khẩu</a></p>
                <p>Liên kết hết hạn sau 30 phút. Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>
                """.formatted(esc(shopName), esc(link));
        return deliver(to, "Đặt lại mật khẩu " + shopName, body);
    }

    /** Email chao mung sau khi dang ky. */
    public void sendWelcome(String to, String fullName) {
        String name = esc(fullName);
        String body = """
                <p>Xin chào <b>%s</b>,</p>
                <p>Cảm ơn bạn đã đăng ký tài khoản tại <b>%s</b>. Từ giờ bạn có thể mua văn phòng phẩm, theo dõi đơn hàng và
                nhận tư vấn từ trợ lý ảo của cửa hàng.</p>
                <p><a href="%s" style="display:inline-block;padding:10px 18px;background:#2563eb;color:#fff;border-radius:8px;text-decoration:none">Bắt đầu mua sắm</a></p>
                """.formatted(name, esc(shopName), esc(shopUrl));
        send(to, "Chào mừng bạn đến với " + shopName, body);
    }

    /** Email xac nhan don hang (COD hoac VNPay). */
    public void sendOrderConfirmation(OrderPlacedEvent e) {
        String body = """
                <p>Xin chào <b>%s</b>,</p>
                <p>%s đã nhận được đơn hàng của bạn.</p>
                <table style="border-collapse:collapse">
                  <tr><td style="padding:4px 16px 4px 0;color:#64748b">Mã đơn hàng</td><td><b>%s</b></td></tr>
                  <tr><td style="padding:4px 16px 4px 0;color:#64748b">Tổng thanh toán</td><td><b>%s</b></td></tr>
                  <tr><td style="padding:4px 16px 4px 0;color:#64748b">Hình thức</td><td>%s</td></tr>
                </table>
                <p>Bạn có thể xem chi tiết và theo dõi trạng thái đơn tại mục <b>Tài khoản → Đơn hàng</b>.</p>
                <p><a href="%s/account/orders" style="display:inline-block;padding:10px 18px;background:#2563eb;color:#fff;border-radius:8px;text-decoration:none">Xem đơn hàng</a></p>
                """.formatted(esc(e.recipientName()), esc(shopName), esc(e.orderCode()), money(e.totalAmount()),
                "VNPAY".equals(e.paymentMethod()) ? "Thanh toán online qua VNPay" : "Thanh toán khi nhận hàng (COD)",
                esc(shopUrl));
        send(e.email(), "Xác nhận đơn hàng " + e.orderCode(), body);
    }

    private void send(String to, String subject, String htmlBody) {
        deliver(to, subject, htmlBody);
    }

    private boolean deliver(String to, String subject, String htmlBody) {
        if (to == null || to.isBlank()) {
            return false;
        }
        if (!isConfigured()) {
            log.info("Chưa cấu hình mail (MAIL_USERNAME) - bỏ qua email \"{}\" gửi tới {}", subject, to);
            return false;
        }
        try {
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, StandardCharsets.UTF_8.name());
            helper.setFrom(from, shopName);
            helper.setTo(to.trim());
            helper.setSubject(subject);
            helper.setText(layout(htmlBody), true);
            sender.send(message);
            log.info("Đã gửi email \"{}\" tới {}", subject, to);
            return true;
        } catch (Exception ex) {
            log.warn("Gửi email \"{}\" tới {} thất bại: {}", subject, to, ex.getMessage());
            return false;
        }
    }

    private String layout(String inner) {
        return """
                <div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;color:#1e293b;max-width:560px;margin:auto">
                  <h2 style="color:#2563eb;margin-bottom:8px">%s</h2>
                  %s
                  <hr style="border:none;border-top:1px solid #e2e8f0;margin:24px 0">
                  <p style="font-size:12px;color:#94a3b8">Đây là email tự động, vui lòng không trả lời.</p>
                </div>
                """.formatted(esc(shopName), inner);
    }

    private static String esc(String s) {
        return HtmlUtils.htmlEscape(s == null ? "" : s);
    }

    private static String money(BigDecimal amount) {
        NumberFormat nf = NumberFormat.getInstance(Locale.of("vi", "VN"));
        nf.setMaximumFractionDigits(0);
        return nf.format(amount == null ? BigDecimal.ZERO : amount) + "đ";
    }
}
