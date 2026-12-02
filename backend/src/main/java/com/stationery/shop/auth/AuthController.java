package com.stationery.shop.auth;

import com.stationery.shop.auth.AuthDtos.ForgotPasswordRequest;
import com.stationery.shop.auth.AuthDtos.LoginRequest;
import com.stationery.shop.auth.AuthDtos.RegisterRequest;
import com.stationery.shop.auth.AuthDtos.ResetPasswordRequest;
import com.stationery.shop.auth.AuthDtos.UpdateProfileRequest;
import com.stationery.shop.auth.AuthDtos.UserResponse;
import com.stationery.shop.dto.UserDto;
import com.stationery.shop.entity.User;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.context.SecurityContextHolderStrategy;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

/** Dang ky / dang nhap / dang xuat / phien hien tai + ho so ca nhan. Khop docs/api-contract.md muc 1. */
@RestController
@RequestMapping("/api")
public class AuthController {

    private final AuthService authService;
    private final CurrentUser currentUser;
    private final SecurityContextRepository securityContextRepository;
    private final SecurityContextHolderStrategy contextStrategy = SecurityContextHolder.getContextHolderStrategy();

    public AuthController(AuthService authService, CurrentUser currentUser,
                          SecurityContextRepository securityContextRepository) {
        this.authService = authService;
        this.currentUser = currentUser;
        this.securityContextRepository = securityContextRepository;
    }

    @PostMapping("/auth/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(new UserResponse(authService.register(req)));
    }

    @PostMapping("/auth/login")
    public UserResponse login(@Valid @RequestBody LoginRequest req, HttpServletRequest request,
                              HttpServletResponse response) {
        User user = authService.authenticate(req);

        // Chong session fixation: doi id session cu (neu co) truoc khi gan nguoi dung.
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        AppUserDetails principal = new AppUserDetails(user);
        var authentication = UsernamePasswordAuthenticationToken.authenticated(principal, null,
                principal.getAuthorities());
        SecurityContext context = contextStrategy.createEmptyContext();
        context.setAuthentication(authentication);
        contextStrategy.setContext(context);
        securityContextRepository.saveContext(context, request, response); // tao session + cookie JSESSIONID
        principal.eraseCredentials();
        return new UserResponse(UserDto.from(user));
    }

    @PostMapping("/auth/forgot-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void forgotPassword(@Valid @RequestBody ForgotPasswordRequest req) {
        authService.forgotPassword(req);
    }

    @PostMapping("/auth/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        authService.resetPassword(req);
    }

    @PostMapping("/auth/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        new SecurityContextLogoutHandler().logout(request, response,
                contextStrategy.getContext().getAuthentication());
        return ResponseEntity.noContent().build();
    }

    /** FE goi khi tai trang de khoi phuc phien. 401 neu chua dang nhap (do SecurityConfig). */
    @GetMapping("/auth/me")
    public UserResponse me(HttpServletRequest request, HttpServletResponse response) {
        try {
            return new UserResponse(UserDto.from(currentUser.requireEntity()));
        } catch (RuntimeException e) {
            // Tai khoan da bi xoa/khoa -> huy session cu.
            new SecurityContextLogoutHandler().logout(request, response, contextStrategy.getContext().getAuthentication());
            throw e;
        }
    }

    @GetMapping("/users/me")
    public UserDto profile() {
        return authService.get(currentUser.requireId());
    }

    @PutMapping("/users/me")
    public UserDto updateProfile(@Valid @RequestBody UpdateProfileRequest req) {
        return authService.updateProfile(currentUser.requireId(), req);
    }

    @GetMapping(value = "/users/me/avatar", produces = MediaType.IMAGE_JPEG_VALUE)
    public ResponseEntity<byte[]> avatar() {
        byte[] image = currentUser.requireEntity().getAvatarImage();
        if (image == null) {
            return ResponseEntity.notFound().cacheControl(CacheControl.noStore()).build();
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).contentType(MediaType.IMAGE_JPEG).body(image);
    }

    @PutMapping(value = "/users/me/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public UserDto updateAvatar(@RequestParam("file") MultipartFile file) {
        return authService.updateAvatar(currentUser.requireId(), file);
    }
}
