package com.stationery.shop.notification;

import com.stationery.shop.notification.NotificationDtos.NotificationDto;

/**
 * Phat sau khi luu thong bao; listener chi day WebSocket sau khi transaction commit
 * (tranh gui realtime khi DB rollback).
 */
public record NotificationCreatedEvent(String userEmail, Long userId, NotificationDto notification) {
}
