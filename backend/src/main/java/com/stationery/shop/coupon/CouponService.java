package com.stationery.shop.coupon;

import com.stationery.shop.config.ApiException;
import com.stationery.shop.coupon.CouponDtos.AvailabilityStatus;
import com.stationery.shop.coupon.CouponDtos.AvailableCouponDto;
import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.User;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Set;

@Service
public class CouponService {

    private final CouponRepository coupons;
    private final CouponUsageRepository usages;

    public CouponService(CouponRepository coupons, CouponUsageRepository usages) {
        this.coupons = coupons;
        this.usages = usages;
    }

    public record Quote(String code, BigDecimal discount, BigDecimal payable) {
    }

    /**
     * Danh sach ma dang hien (active, chua het han) kem trang thai theo user + subtotal gio.
     * An ma inactive / het han; EXHAUSTED van hien de giai thich.
     */
    @Transactional(readOnly = true)
    public List<AvailableCouponDto> listForCustomer(Long userId, BigDecimal subtotal) {
        BigDecimal base = subtotal == null ? BigDecimal.ZERO : subtotal;
        Set<Long> usedIds = usages.findCouponIdsByUserId(userId);
        LocalDateTime now = LocalDateTime.now();

        List<AvailableCouponDto> result = new ArrayList<>();
        for (Coupon c : coupons.findAllByOrderByIdDesc()) {
            if (!c.isActive()) {
                continue;
            }
            if (c.getExpiresAt() != null && c.getExpiresAt().isBefore(now)) {
                continue;
            }

            boolean exhausted = c.getUsageLimit() != null && c.getUsedCount() >= c.getUsageLimit();
            AvailabilityStatus status;
            String reason = null;
            BigDecimal discountPreview = null;

            if (usedIds.contains(c.getId())) {
                status = AvailabilityStatus.USED;
                reason = "Bạn đã sử dụng mã này";
            } else if (exhausted) {
                status = AvailabilityStatus.EXHAUSTED;
                reason = "Mã giảm giá đã hết lượt dùng";
            } else if (c.getMinOrder() != null && base.compareTo(c.getMinOrder()) < 0) {
                status = AvailabilityStatus.MIN_ORDER_NOT_MET;
                reason = "Đơn hàng chưa đủ " + c.getMinOrder().toPlainString() + "đ";
            } else {
                status = AvailabilityStatus.AVAILABLE;
                discountPreview = computeDiscount(c, base);
            }

            result.add(new AvailableCouponDto(
                    c.getId(), c.getCode(), c.getType(), c.getValue(), c.getMinOrder(),
                    c.getExpiresAt(), c.getUsageLimit(), status, reason, discountPreview));
        }

        result.sort(Comparator
                .comparingInt((AvailableCouponDto d) -> statusRank(d.status()))
                .thenComparing(AvailableCouponDto::code));
        return result;
    }

    /** Tinh giam gia, khong tang so lan dung. Kiem tra user chua dung ma. */
    @Transactional(readOnly = true)
    public Quote preview(String rawCode, BigDecimal subtotal, Long userId) {
        Coupon coupon = load(rawCode, false);
        assertNotUsedByUser(coupon.getId(), userId);
        return quote(coupon, subtotal);
    }

    /**
     * Khoa dong coupon, tang used_count, ghi coupon_usages.
     * Goi trong transaction dat hang SAU KHI order da co id.
     */
    @Transactional
    public Quote consume(String rawCode, BigDecimal subtotal, User user, Order order) {
        Coupon coupon = load(rawCode, true);
        assertNotUsedByUser(coupon.getId(), user.getId());
        Quote quote = quote(coupon, subtotal);
        coupon.setUsedCount(coupon.getUsedCount() + 1);

        CouponUsage usage = new CouponUsage();
        usage.setCoupon(coupon);
        usage.setUser(user);
        usage.setOrder(order);
        try {
            usages.saveAndFlush(usage);
        } catch (DataIntegrityViolationException e) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "couponCode", "Bạn đã sử dụng mã giảm giá này");
        }
        return quote;
    }

    /**
     * Hoan luot khi don bi huy: xoa usage + giam used_count.
     * An toan neu goi nhieu lan (usage da xoa thi bo qua).
     */
    @Transactional
    public void releaseForOrder(Order order) {
        if (order == null || order.getCouponCode() == null || order.getCouponCode().isBlank()) {
            return;
        }
        if (order.getUser() == null) {
            return;
        }
        String code = normalize(order.getCouponCode());
        Coupon coupon = coupons.findForUpdate(code).orElse(null);
        if (coupon == null) {
            return;
        }
        usages.findByCouponIdAndUserId(coupon.getId(), order.getUser().getId()).ifPresent(usage -> {
            usages.delete(usage);
            coupon.setUsedCount(Math.max(0, coupon.getUsedCount() - 1));
        });
    }

    private void assertNotUsedByUser(Long couponId, Long userId) {
        if (userId != null && usages.existsByCouponIdAndUserId(couponId, userId)) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "couponCode", "Bạn đã sử dụng mã giảm giá này");
        }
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
        BigDecimal discount = computeDiscount(coupon, base);
        return new Quote(coupon.getCode(), discount, base.subtract(discount));
    }

    private static BigDecimal computeDiscount(Coupon coupon, BigDecimal base) {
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
        return discount;
    }

    private static int statusRank(AvailabilityStatus status) {
        return switch (status) {
            case AVAILABLE -> 0;
            case MIN_ORDER_NOT_MET -> 1;
            case USED -> 2;
            case EXHAUSTED -> 3;
        };
    }

    public static String normalize(String raw) {
        if (raw == null || raw.isBlank()) {
            return null;
        }
        return raw.trim().toUpperCase();
    }
}
