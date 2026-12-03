package com.stationery.shop.admin.user;

import com.stationery.shop.admin.user.AdminUserDtos.CreateAdminRequest;
import com.stationery.shop.admin.user.AdminUserDtos.StatusRequest;
import com.stationery.shop.admin.user.AdminUserDtos.UpdateUserRequest;
import com.stationery.shop.admin.user.AdminUserDtos.UserDetail;
import com.stationery.shop.admin.user.AdminUserDtos.UserStatsResponse;
import com.stationery.shop.admin.user.AdminUserDtos.UserSummary;
import com.stationery.shop.catalog.CatalogDtos.PageResponse;
import com.stationery.shop.entity.Role;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/**
 * API quan ly tai khoan khach hang. Chi ADMIN (SecurityConfig: /api/admin/**).
 * Hop dong: docs/api-contract.md muc "Tai khoan".
 */
@RestController
@RequestMapping("/api/admin/users")
public class AdminUserController {

    private final AdminUserService userService;

    public AdminUserController(AdminUserService userService) {
        this.userService = userService;
    }

    @GetMapping("/stats")
    public UserStatsResponse stats() {
        return userService.stats();
    }

    @GetMapping
    public PageResponse<UserSummary> list(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(required = false) String name,
            @RequestParam(required = false) String email,
            @RequestParam(required = false) String phone,
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) Boolean status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return userService.list(q, name, email, phone, role, status, from, to, sort, page, size);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UserSummary create(@Valid @RequestBody CreateAdminRequest body) {
        return userService.createAdmin(body);
    }

    @GetMapping("/{id}")
    public UserDetail get(@PathVariable Long id) {
        return userService.get(id);
    }

    @PutMapping("/{id}")
    public UserSummary update(@PathVariable Long id, @Valid @RequestBody UpdateUserRequest body) {
        return userService.update(id, body);
    }

    @PatchMapping("/{id}/status")
    public UserSummary setStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest body) {
        return userService.setStatus(id, body);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        userService.delete(id);
    }
}
