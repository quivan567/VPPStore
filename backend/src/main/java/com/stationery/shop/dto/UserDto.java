package com.stationery.shop.dto;

import com.stationery.shop.entity.Role;
import com.stationery.shop.entity.User;

import java.time.LocalDateTime;

/** Thong tin tai khoan tra ve cho frontend. TUYET DOI khong co password. Khop docs/api-contract.md. */
public record UserDto(Long id, String fullName, String email, String phone, String address, Role role,
                      boolean status, LocalDateTime createdAt, String avatarUrl) {

    public static UserDto from(User u) {
        return new UserDto(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getAddress(), u.getRole(),
                u.isStatus(), u.getCreatedAt(), u.getAvatarVersion() == null ? null
                : "/api/users/me/avatar?v=" + u.getAvatarVersion());
    }
}
