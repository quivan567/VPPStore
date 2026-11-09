package com.stationery.shop.security;

import com.stationery.shop.entity.User;
import com.stationery.shop.exception.ApiException;
import com.stationery.shop.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Optional;

/**
 * Lay nguoi dang dang nhap trong bat ky controller/service nao (Checkout, don hang cua toi, ho so...):
 * <pre>
 *   Long userId = currentUser.requireId();   // nem 401 neu chua dang nhap
 *   User user   = currentUser.requireEntity();
 * </pre>
 * Khong tin du lieu user do client gui len - luon lay tu day.
 */
@Component
public class CurrentUser {

    private final UserRepository users;

    public CurrentUser(UserRepository users) {
        this.users = users;
    }

    /** Id nguoi dung dang dang nhap, hoac rong neu la khach. */
    public Optional<Long> id() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && auth.getPrincipal() instanceof AppUserDetails details) {
            return Optional.of(details.getId());
        }
        return Optional.empty();
    }

    public Long requireId() {
        return id().orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập để tiếp tục"));
    }

    /** Tai tu DB; neu tai khoan da bi xoa/khoa thi coi nhu chua dang nhap (401/403). */
    public User requireEntity() {
        User user = users.findById(requireId())
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập không còn hiệu lực"));
        if (!user.isStatus()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản đã bị khóa");
        }
        return user;
    }
}
