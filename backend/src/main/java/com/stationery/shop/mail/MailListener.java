package com.stationery.shop.mail;

import com.stationery.shop.auth.UserRegisteredEvent;
import com.stationery.shop.order.OrderPlacedEvent;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Lang nghe su kien nghiep vu va gui email o luong rieng (@Async), CHI SAU KHI transaction commit
 * (neu rollback thi khong gui). fallbackExecution = true: su kien phat ngoai transaction van duoc xu ly.
 */
@Component
public class MailListener {

    private final MailService mail;

    public MailListener(MailService mail) {
        this.mail = mail;
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onUserRegistered(UserRegisteredEvent e) {
        mail.sendWelcome(e.email(), e.fullName());
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void onOrderPlaced(OrderPlacedEvent e) {
        mail.sendOrderConfirmation(e);
    }
}
