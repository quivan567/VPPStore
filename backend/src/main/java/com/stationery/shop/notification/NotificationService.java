package com.stationery.shop.notification;

import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.entity.Notification;
import com.stationery.shop.entity.NotificationType;
import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.User;
import com.stationery.shop.notification.NotificationDtos.NotificationDto;
import com.stationery.shop.notification.NotificationDtos.UnreadCountDto;
import com.stationery.shop.repository.NotificationRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Tao va doc thong bao in-app cua khach: dat hang, thanh toan VNPay, cap nhat trang thai tu admin.
 * Sau khi luu DB, phat {@link NotificationCreatedEvent} de day WebSocket (AFTER_COMMIT).
 */
@Service
public class NotificationService {

    private final NotificationRepository notifications;
    private final CurrentUser currentUser;
    private final ApplicationEventPublisher events;

    public NotificationService(NotificationRepository notifications, CurrentUser currentUser,
                               ApplicationEventPublisher events) {
        this.notifications = notifications;
        this.currentUser = currentUser;
        this.events = events;
    }

    @Transactional(readOnly = true)
    public List<NotificationDto> listMine() {
        return notifications.findByUserIdOrderByCreatedAtDescIdDesc(currentUser.requireId()).stream()
                .map(NotificationDto::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public UnreadCountDto unreadCount() {
        return new UnreadCountDto(notifications.countByUserIdAndReadFalse(currentUser.requireId()));
    }

    @Transactional
    public NotificationDto markRead(Long id) {
        Notification n = notifications.findByIdAndUserId(id, currentUser.requireId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy thông báo"));
        if (!n.isRead()) {
            n.setRead(true);
            notifications.save(n);
        }
        return NotificationDto.from(n);
    }

    @Transactional
    public UnreadCountDto markAllRead() {
        Long userId = currentUser.requireId();
        notifications.markAllRead(userId);
        return new UnreadCountDto(0);
    }

    /** Dat hang thanh cong (COD / VNPay). */
    @Transactional
    public void notifyOrderPlaced(Order order) {
        String method = order.getPaymentMethod();
        String body = "COD".equalsIgnoreCase(method)
                ? "Đơn hàng " + order.getOrderCode() + " đã được tạo và đang chờ cửa hàng xác nhận."
                : "Đơn hàng " + order.getOrderCode() + " đã được tạo. Vui lòng hoàn tất thanh toán VNPay để cửa hàng xử lý đơn.";
        save(order.getUser(), order, NotificationType.ORDER_PLACED, "Đặt hàng thành công", body);
    }

    /** Thanh toan VNPay thanh cong (chi goi lan dau don chuyen sang PAID). */
    @Transactional
    public void notifyPaymentSuccess(Order order) {
        String body = order.getOrderStatus() == OrderStatus.CANCELLED
                ? "Cửa hàng đã nhận thanh toán VNPay cho đơn " + order.getOrderCode()
                        + " sau khi đơn bị hủy. Vui lòng liên hệ cửa hàng để được hỗ trợ hoàn tiền."
                : "Đơn hàng " + order.getOrderCode() + " đã thanh toán qua VNPay thành công và đang chờ cửa hàng xác nhận.";
        save(order.getUser(), order, NotificationType.PAYMENT_SUCCESS, "Thanh toán thành công", body);
    }

    /**
     * Admin cap nhat trang thai. Neu co customerMessage thi dung noi dung do;
     * neu khong van gui thong bao mac dinh ve trang thai moi.
     */
    @Transactional
    public void notifyOrderStatus(Order order, OrderStatus next, String customerMessage) {
        String title = "Cập nhật đơn hàng " + order.getOrderCode();
        String custom = blankToNull(customerMessage);
        String body = custom != null
                ? custom
                : "Đơn hàng " + order.getOrderCode() + " đã chuyển sang trạng thái: " + label(next) + ".";
        save(order.getUser(), order, NotificationType.ORDER_STATUS, title, body);
    }

    private void save(User user, Order order, NotificationType type, String title, String message) {
        Notification n = new Notification();
        n.setUser(user);
        n.setOrder(order);
        n.setType(type);
        n.setTitle(title);
        n.setMessage(message);
        // saveAndFlush de co id truoc khi map DTO / day realtime
        notifications.saveAndFlush(n);
        NotificationDto dto = NotificationDto.from(n);
        events.publishEvent(new NotificationCreatedEvent(user.getEmail(), user.getId(), dto));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static String label(OrderStatus s) {
        return switch (s) {
            case PENDING -> "Chờ duyệt";
            case CONFIRMED -> "Đang chuẩn bị hàng";
            case SHIPPING -> "Đang giao hàng";
            case COMPLETED -> "Đã hoàn thành";
            case CANCELLED -> "Đã hủy";
        };
    }
}
