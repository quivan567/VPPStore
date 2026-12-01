package com.stationery.shop.auth;

import com.stationery.shop.auth.AuthDtos.ForgotPasswordRequest;
import com.stationery.shop.auth.AuthDtos.ResetPasswordRequest;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.entity.User;
import com.stationery.shop.mail.MailService;
import com.stationery.shop.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServicePasswordResetTest {

    @Mock UserRepository users;
    @Mock PasswordResetTokenRepository resetTokens;
    @Mock ApplicationEventPublisher events;
    @Mock MailService mail;

    AuthService service;

    @BeforeEach
    void setUp() {
        service = new AuthService(users, resetTokens, new BCryptPasswordEncoder(), events, mail, "http://localhost:5173");
    }

    @Test
    void emailKhongTonTaiVanThanhCong() {
        when(users.findByEmailIgnoreCase("khongco@gmail.com")).thenReturn(Optional.empty());

        service.forgotPassword(new ForgotPasswordRequest("khongco@gmail.com"));

        verify(mail, never()).sendResetLink(anyString(), anyString());
    }

    @Test
    void tokenHetHanBiTuChoi() {
        PasswordResetToken token = new PasswordResetToken();
        token.setExpiresAt(LocalDateTime.now().minusMinutes(1));
        token.setUser(new User());
        when(resetTokens.findByTokenHashAndUsedAtIsNull(org.mockito.ArgumentMatchers.anyString()))
                .thenReturn(Optional.of(token));

        ApiException ex = assertThrows(ApiException.class,
                () -> service.resetPassword(new ResetPasswordRequest("token-cu", "MatKhauMoi1")));

        assertEquals(400, ex.getStatus().value());
    }
}
