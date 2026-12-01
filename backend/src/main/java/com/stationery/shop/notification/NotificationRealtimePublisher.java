package com.stationery.shop.notification;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Day event notification:new toi hang doi rieng cua khach sau khi DB commit.
 * Destination client: /user/queue/notifications (map theo email Principal).
 */
@Component
public class NotificationRealtimePublisher {

    private static final Logger log = LoggerFactory.getLogger(NotificationRealtimePublisher.class);

    /** Client subscribe: /user/queue/notifications */
    public static final String USER_QUEUE = "/queue/notifications";

    private final SimpMessagingTemplate messaging;

    public NotificationRealtimePublisher(SimpMessagingTemplate messaging) {
        this.messaging = messaging;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onNotificationCreated(NotificationCreatedEvent event) {
        try {
            // convertAndSendToUser dung Principal.getName() = email (AppUserDetails)
            messaging.convertAndSendToUser(event.userEmail(), USER_QUEUE, event.notification());
            log.debug("Pushed notification:new userId={} notificationId={}",
                    event.userId(), event.notification().id());
        } catch (Exception e) {
            // Khong lam fail nghiep vu neu broker loi; REST van con lich su thong bao
            log.warn("Không đẩy được thông báo realtime userId={}: {}", event.userId(), e.getMessage());
        }
    }
}
