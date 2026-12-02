package com.stationery.shop.notification;

import com.stationery.shop.entity.Notification;
import com.stationery.shop.entity.NotificationType;

import java.time.LocalDateTime;

public final class NotificationDtos {

    private NotificationDtos() {
    }

    public record NotificationDto(Long id, NotificationType type, String title, String message,
                                  boolean read, Long orderId, String orderCode, LocalDateTime createdAt) {

        public static NotificationDto from(Notification n) {
            Long orderId = n.getOrder() != null ? n.getOrder().getId() : null;
            String orderCode = n.getOrder() != null ? n.getOrder().getOrderCode() : null;
            return new NotificationDto(n.getId(), n.getType(), n.getTitle(), n.getMessage(),
                    n.isRead(), orderId, orderCode, n.getCreatedAt());
        }
    }

    public record UnreadCountDto(long unreadCount) {
    }
}
