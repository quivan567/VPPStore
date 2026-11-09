package com.stationery.shop.service;

import com.stationery.shop.event.OrderPlacedEvent;
import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.Test;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSender;

import java.math.BigDecimal;
import java.util.Properties;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MailServiceTest {

    private final JavaMailSender sender = mock(JavaMailSender.class);

    private MailService service(String username) {
        when(sender.createMimeMessage()).thenReturn(new MimeMessage(Session.getInstance(new Properties())));
        return new MailService(sender, username, "", "VPP Store", "http://localhost:5173");
    }

    @Test
    void khongGuiKhiChuaCauHinhMail() {
        MailService mail = service("");
        mail.sendWelcome("a@gmail.com", "An");
        verify(sender, never()).send(any(MimeMessage.class));
    }

    @Test
    void guiMailChaoMungKhiDaCauHinh() {
        service("shop@gmail.com").sendWelcome("a@gmail.com", "An <script>");
        verify(sender).send(any(MimeMessage.class));
    }

    @Test
    void guiMailXacNhanDonHang() {
        OrderPlacedEvent e = new OrderPlacedEvent(1L, "VPP20260101001", "a@gmail.com", "An", new BigDecimal("125000"));
        service("shop@gmail.com").sendOrderConfirmation(e);
        verify(sender).send(any(MimeMessage.class));
    }

    @Test
    void guiThatBaiKhongNemLoi() {
        MailService mail = service("shop@gmail.com");
        org.mockito.Mockito.doThrow(new MailSendException("smtp down")).when(sender).send(any(MimeMessage.class));
        assertDoesNotThrow(() -> mail.sendWelcome("a@gmail.com", "An"));
    }
}
