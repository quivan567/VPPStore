package com.stationery.shop.admin.user;

import com.stationery.shop.dto.OrderDto;
import com.stationery.shop.entity.Role;
import com.stationery.shop.entity.User;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** DTO quan ly tai khoan khach hang (admin). Khong bao gio chua password. */
public final class AdminUserDtos {

    private AdminUserDtos() {
    }

    public record UserSummary(
            Long id,
            String fullName,
            String email,
            String phone,
            String address,
            Role role,
            boolean status,
            LocalDateTime createdAt,
            long orderCount
    ) {
        public static UserSummary from(User u, long orderCount) {
            return new UserSummary(u.getId(), u.getFullName(), u.getEmail(), u.getPhone(), u.getAddress(),
                    u.getRole(), u.isStatus(), u.getCreatedAt(), orderCount);
        }
    }

    public record AddressCard(
            String recipientName,
            String phone,
            String shippingAddress,
            boolean fromProfile,
            int usageCount
    ) {
    }

    public record UserDetail(
            Long id,
            String fullName,
            String email,
            String phone,
            String address,
            Role role,
            boolean status,
            LocalDateTime createdAt,
            LocalDateTime updatedAt,
            long orderCount,
            BigDecimal totalSpent,
            long completedOrders,
            long processingOrders,
            List<AddressCard> addresses,
            List<OrderDto> orders
    ) {
    }

    public record UserStatsResponse(
            long totalCustomers,
            long newCustomers,
            long activeCustomers,
            long lockedCustomers,
            Double newCustomersChangePct
    ) {
    }

    public record UpdateUserRequest(
            @NotBlank(message = "Vui lòng nhập họ tên")
            @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
            String fullName,
            @Size(max = 15, message = "Số điện thoại tối đa 15 ký tự")
            String phone,
            @Size(max = 255, message = "Địa chỉ tối đa 255 ký tự")
            String address,
            @NotNull(message = "Vui lòng chọn trạng thái")
            Boolean status
    ) {
    }

    public record StatusRequest(
            @NotNull(message = "Vui lòng chọn trạng thái")
            Boolean status
    ) {
    }
}
