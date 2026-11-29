package com.stationery.shop.admin.coupon;

import com.stationery.shop.coupon.Coupon;
import com.stationery.shop.coupon.CouponType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public final class AdminCouponDtos {

    private AdminCouponDtos() {
    }

    public record CouponRequest(
            @NotBlank(message = "Vui lòng nhập mã") @Size(max = 30, message = "Mã tối đa 30 ký tự")
            String code,
            @NotNull(message = "Vui lòng chọn loại giảm")
            CouponType type,
            @NotNull(message = "Vui lòng nhập giá trị giảm")
            BigDecimal value,
            BigDecimal minOrder,
            LocalDateTime expiresAt,
            Integer usageLimit,
            Boolean active) {
    }

    public record CouponResponse(Long id, String code, CouponType type, BigDecimal value, BigDecimal minOrder,
                                 LocalDateTime expiresAt, boolean active, Integer usageLimit, int usedCount) {

        public static CouponResponse from(Coupon c) {
            return new CouponResponse(c.getId(), c.getCode(), c.getType(), c.getValue(), c.getMinOrder(),
                    c.getExpiresAt(), c.isActive(), c.getUsageLimit(), c.getUsedCount());
        }
    }
}
