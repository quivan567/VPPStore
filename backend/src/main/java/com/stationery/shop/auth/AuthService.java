package com.stationery.shop.auth;

import com.stationery.shop.auth.AuthDtos.ForgotPasswordRequest;
import com.stationery.shop.auth.AuthDtos.LoginRequest;
import com.stationery.shop.auth.AuthDtos.RegisterRequest;
import com.stationery.shop.auth.AuthDtos.ResetPasswordRequest;
import com.stationery.shop.auth.AuthDtos.UpdateProfileRequest;
import com.stationery.shop.mail.MailService;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.dto.UserDto;
import com.stationery.shop.entity.Role;
import com.stationery.shop.entity.User;
import com.stationery.shop.repository.UserRepository;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class AuthService {

    private static final String EMAIL_TAKEN = "Email đã được sử dụng";

    private final UserRepository users;
    private final PasswordResetTokenRepository resetTokens;
    private final PasswordEncoder encoder;
    private final ApplicationEventPublisher events;
    private final MailService mail;
    private final String shopUrl;
    /** Hash gia de so sanh khi email khong ton tai -> thoi gian phan hoi khong tiet lo email co ton tai hay khong. */
    private final String dummyHash;

    public AuthService(UserRepository users, PasswordResetTokenRepository resetTokens, PasswordEncoder encoder,
                       ApplicationEventPublisher events, MailService mail,
                       @Value("${app.mail.shop-url:http://localhost:5173}") String shopUrl) {
        this.users = users;
        this.resetTokens = resetTokens;
        this.encoder = encoder;
        this.events = events;
        this.mail = mail;
        this.shopUrl = shopUrl;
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

    @Transactional
    public UserDto updateAvatar(Long userId, MultipartFile file) {
        User user = load(userId);
        if (!user.isStatus()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản đã bị khóa");
        }
        user.setAvatarImage(AvatarImage.prepare(file));
        user.setAvatarVersion(UUID.randomUUID().toString());
        return UserDto.from(user);
    }

    /**
     * Gui link dat lai mat khau. Email khong ton tai van tra thanh cong de khong lo tai khoan.
     * Chua cau hinh mail thi 503.
     */
    @Transactional
    public void forgotPassword(ForgotPasswordRequest req) {
        User user = users.findByEmailIgnoreCase(req.email().trim()).orElse(null);
        if (user == null || !user.isStatus()) {
            return;
        }
        byte[] raw = new byte[32];
        new SecureRandom().nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        resetTokens.deleteByUser_Id(user.getId());
        PasswordResetToken row = new PasswordResetToken();
        row.setUser(user);
        row.setTokenHash(sha256(token));
        row.setExpiresAt(LocalDateTime.now().plusMinutes(30));
        resetTokens.save(row);
        String link = shopUrl.replaceAll("/$", "") + "/reset-password?token=" + token;
        if (!mail.sendResetLink(user.getEmail(), link)) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Chưa gửi được email đặt lại mật khẩu. Hãy cấu hình MAIL_USERNAME trong backend/.env rồi thử lại.");
        }
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest req) {
        PasswordResetToken row = resetTokens.findByTokenHashAndUsedAtIsNull(sha256(req.token().trim()))
                .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Liên kết đặt lại mật khẩu không hợp lệ hoặc đã dùng"));
        if (row.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Liên kết đặt lại mật khẩu đã hết hạn");
        }
        User user = row.getUser();
        user.setPassword(encoder.encode(req.password()));
        row.setUsedAt(LocalDateTime.now());
    }

    private static String sha256(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(token.getBytes(java.nio.charset.StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private User load(Long userId) {
        return users.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Phiên đăng nhập không còn hiệu lực"));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
