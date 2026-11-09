package com.stationery.shop.controller;

import com.stationery.shop.dto.AuthDtos.LoginRequest;
import com.stationery.shop.dto.AuthDtos.RegisterRequest;
import com.stationery.shop.dto.AuthDtos.UpdateProfileRequest;
import com.stationery.shop.dto.AuthDtos.UserResponse;
import com.stationery.shop.dto.UserDto;
import com.stationery.shop.security.AuthSessionManager;
import com.stationery.shop.security.CurrentUser;
import com.stationery.shop.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/** Dang ky / dang nhap / dang xuat / phien hien tai + ho so ca nhan. Khop docs/api-contract.md muc 1. */
@RestController
@RequestMapping("/api")
public class AuthController {

    private final AuthService authService;
    private final AuthSessionManager sessions;
    private final CurrentUser currentUser;

    public AuthController(AuthService authService, AuthSessionManager sessions, CurrentUser currentUser) {
        this.authService = authService;
        this.sessions = sessions;
        this.currentUser = currentUser;
    }

    @PostMapping("/auth/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(new UserResponse(authService.register(req)));
    }

    @PostMapping("/auth/login")
    public UserResponse login(@Valid @RequestBody LoginRequest req, HttpServletRequest request,
                              HttpServletResponse response) {
        return new UserResponse(sessions.login(req, request, response));
    }

    @PostMapping("/auth/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        sessions.logout(request, response);
        return ResponseEntity.noContent().build();
    }

    /** FE goi khi tai trang de khoi phuc phien. 401 neu chua dang nhap (do SecurityConfig). */
    @GetMapping("/auth/me")
    public UserResponse me(HttpServletRequest request, HttpServletResponse response) {
        return new UserResponse(sessions.currentUserOrLogout(request, response));
    }

    @GetMapping("/users/me")
    public UserDto profile() {
        return authService.get(currentUser.requireId());
    }

    @PutMapping("/users/me")
    public UserDto updateProfile(@Valid @RequestBody UpdateProfileRequest req) {
        return authService.updateProfile(currentUser.requireId(), req);
    }
}
