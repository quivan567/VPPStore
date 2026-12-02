package com.stationery.shop.coupon;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public final class CouponDtos {

    private CouponDtos() {
    }

    /** Trang thai ma doi voi tai khoan + gio hang hien tai. */
    public enum AvailabilityStatus {
        AVAILABLE,
        USED,
        MIN_ORDER_NOT_MET,
        EXHAUSTED
    }

    public record AvailableCouponDto(
            Long id,
            String code,
            CouponType type,
            BigDecimal value,
            BigDecimal minOrder,
            LocalDateTime expiresAt,
            Integer usageLimit,
            AvailabilityStatus status,
            String reason,
            BigDecimal discountPreview
    ) {
    }
}
