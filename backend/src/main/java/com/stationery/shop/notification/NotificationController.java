package com.stationery.shop.notification;

import com.stationery.shop.notification.NotificationDtos.NotificationDto;
import com.stationery.shop.notification.NotificationDtos.UnreadCountDto;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Thong bao in-app cua khach dang dang nhap. /api/notifications/** yeu cau dang nhap. */
@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notifications;

    public NotificationController(NotificationService notifications) {
        this.notifications = notifications;
    }

    @GetMapping
    public List<NotificationDto> list() {
        return notifications.listMine();
    }

    @GetMapping("/unread-count")
    public UnreadCountDto unreadCount() {
        return notifications.unreadCount();
    }

    @PostMapping("/{id}/read")
    public NotificationDto markRead(@PathVariable Long id) {
        return notifications.markRead(id);
    }

    @PostMapping("/read-all")
    public UnreadCountDto markAllRead() {
        return notifications.markAllRead();
    }
}
