package com.stationery.shop.coupon;

import com.stationery.shop.config.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;

@Service
public class CouponService {

    private final CouponRepository coupons;

    public CouponService(CouponRepository coupons) {
        this.coupons = coupons;
    }

    public record Quote(String code, BigDecimal discount, BigDecimal payable) {
    }

    /** Tinh giam gia, khong tang so lan dung. */
    @Transactional(readOnly = true)
    public Quote preview(String rawCode, BigDecimal subtotal) {
        return quote(load(rawCode, false), subtotal);
    }

    /** Khoa dong coupon va tang used_count. Goi trong transaction dat hang. */
    @Transactional
    public Quote consume(String rawCode, BigDecimal subtotal) {
        Coupon coupon = load(rawCode, true);
        Quote quote = quote(coupon, subtotal);
        coupon.setUsedCount(coupon.getUsedCount() + 1);
        return quote;
    }

    private Coupon load(String rawCode, boolean lock) {
        String code = normalize(rawCode);
        if (code == null) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "couponCode", "Vui lòng nhập mã giảm giá");
        }
        Coupon coupon = (lock ? coupons.findForUpdate(code) : coupons.findByCodeIgnoreCase(code))
                .orElseThrow(() -> ApiException.field(HttpStatus.BAD_REQUEST, "couponCode", "Mã giảm giá không tồn tại"));
        if (!coupon.isActive()) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "couponCode", "Mã giảm giá đã ngừng dùng");
        }
        if (coupon.getExpiresAt() != null && coupon.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "couponCode", "Mã giảm giá đã hết hạn");
        }
        if (coupon.getUsageLimit() != null && coupon.getUsedCount() >= coupon.getUsageLimit()) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "couponCode", "Mã giảm giá đã hết lượt dùng");
        }
        return coupon;
    }

    private Quote quote(Coupon coupon, BigDecimal subtotal) {
        BigDecimal base = subtotal == null ? BigDecimal.ZERO : subtotal;
        if (coupon.getMinOrder() != null && base.compareTo(coupon.getMinOrder()) < 0) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "couponCode",
                    "Đơn hàng chưa đủ " + coupon.getMinOrder().toPlainString() + "đ để dùng mã này");
        }
        BigDecimal discount;
        if (coupon.getType() == CouponType.PERCENT) {
            discount = base.multiply(coupon.getValue()).divide(BigDecimal.valueOf(100), 0, RoundingMode.HALF_UP);
        } else {
            discount = coupon.getValue();
        }
        if (discount.compareTo(base) > 0) {
            discount = base;
        }
        if (discount.compareTo(BigDecimal.ZERO) < 0) {
            discount = BigDecimal.ZERO;
        }
        return new Quote(coupon.getCode(), discount, base.subtract(discount));
    }

    public static String normalize(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        return raw.trim().toUpperCase();
    }
}
