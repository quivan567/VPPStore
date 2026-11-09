package com.stationery.shop.service;

import com.stationery.shop.dto.AuthDtos.LoginRequest;
import com.stationery.shop.dto.AuthDtos.RegisterRequest;
import com.stationery.shop.dto.AuthDtos.UpdateProfileRequest;
import com.stationery.shop.dto.UserDto;
import com.stationery.shop.entity.Role;
import com.stationery.shop.entity.User;
import com.stationery.shop.event.UserRegisteredEvent;
import com.stationery.shop.exception.ApiException;
import com.stationery.shop.repository.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final String EMAIL_TAKEN = "Email đã được sử dụng";

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final ApplicationEventPublisher events;
    /** Hash gia de so sanh khi email khong ton tai -> thoi gian phan hoi khong tiet lo email co ton tai hay khong. */
    private final String dummyHash;

    public AuthService(UserRepository users, PasswordEncoder encoder, ApplicationEventPublisher events) {
        this.users = users;
        this.encoder = encoder;
        this.events = events;
        this.dummyHash = encoder.encode("not-a-real-password");
    }

    @Transactional
    public UserDto register(RegisterRequest req) {
        String email = req.email().trim();
        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.field(HttpStatus.CONFLICT, "email", EMAIL_TAKEN);
        }
        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(email);
        user.setPassword(encoder.encode(req.password()));
        user.setPhone(blankToNull(req.phone()));
        user.setRole(Role.CUSTOMER); // luon la CUSTOMER, khong cho client tu chon quyen
        user.setStatus(true);
        try {
            user = users.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) { // 2 request dang ky cung luc
            throw ApiException.field(HttpStatus.CONFLICT, "email", EMAIL_TAKEN);
        }
        // Thanh vien mail lang nghe su kien nay de gui email chao mung.
        events.publishEvent(new UserRegisteredEvent(user.getId(), user.getEmail(), user.getFullName()));
        return UserDto.from(user);
    }

    /** Kiem tra email + mat khau. 401 neu sai, 403 neu tai khoan bi khoa. Tra ve user de tao session. */
    @Transactional(readOnly = true)
    public User authenticate(LoginRequest req) {
        User user = users.findByEmailIgnoreCase(req.email().trim()).orElse(null);
        boolean ok = encoder.matches(req.password(), user != null ? user.getPassword() : dummyHash);
        if (user == null || !ok) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không đúng");
        }
        if (!user.isStatus()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản đã bị khóa");
        }
        return user;
    }

    @Transactional(readOnly = true)
    public UserDto get(Long userId) {
        return UserDto.from(load(userId));
    }

    @Transactional
    public UserDto updateProfile(Long userId, UpdateProfileRequest req) {
        User user = load(userId);
        String email = req.email().trim();
        if (users.existsByEmailIgnoreCaseAndIdNot(email, userId)) {
            throw ApiException.field(HttpStatus.CONFLICT, "email", EMAIL_TAKEN);
        }
        user.setFullName(req.fullName().trim());
        user.setEmail(email);
        user.setPhone(blankToNull(req.phone()));
        user.setAddress(blankToNull(req.address()));
        try {
            user = users.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) {
            throw ApiException.field(HttpStatus.CONFLICT, "email", EMAIL_TAKEN);
        }
        return UserDto.from(user);
    }

    private User load(Long userId) {
        return users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập không còn hiệu lực"));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
