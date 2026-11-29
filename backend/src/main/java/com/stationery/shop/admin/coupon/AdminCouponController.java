package com.stationery.shop.admin.coupon;

import com.stationery.shop.admin.coupon.AdminCouponDtos.CouponRequest;
import com.stationery.shop.admin.coupon.AdminCouponDtos.CouponResponse;
import com.stationery.shop.coupon.Coupon;
import com.stationery.shop.coupon.CouponRepository;
import com.stationery.shop.coupon.CouponService;
import com.stationery.shop.coupon.CouponType;
import com.stationery.shop.config.ApiException;
import jakarta.validation.Valid;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/admin/coupons")
public class AdminCouponController {

    private final CouponRepository coupons;

    public AdminCouponController(CouponRepository coupons) {
        this.coupons = coupons;
    }

    @GetMapping
    public List<CouponResponse> list() {
        return coupons.findAllByOrderByIdDesc().stream().map(CouponResponse::from).toList();
    }

    @PostMapping
    public ResponseEntity<CouponResponse> create(@Valid @RequestBody CouponRequest req) {
        String code = CouponService.normalize(req.code());
        if (coupons.findByCodeIgnoreCase(code).isPresent()) {
            throw ApiException.field(HttpStatus.CONFLICT, "code", "Mã giảm giá đã tồn tại");
        }
        Coupon coupon = new Coupon();
        apply(coupon, req, code);
        try {
            coupon = coupons.saveAndFlush(coupon);
        } catch (DataIntegrityViolationException e) {
            throw ApiException.field(HttpStatus.CONFLICT, "code", "Mã giảm giá đã tồn tại");
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(CouponResponse.from(coupon));
    }

    @PatchMapping("/{id}/status")
    public CouponResponse status(@PathVariable Long id, @RequestBody java.util.Map<String, Boolean> body) {
        Coupon coupon = coupons.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy mã giảm giá"));
        coupon.setActive(Boolean.TRUE.equals(body.get("active")));
        return CouponResponse.from(coupons.save(coupon));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        if (!coupons.existsById(id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy mã giảm giá");
        }
        coupons.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private static void apply(Coupon coupon, CouponRequest req, String code) {
        coupon.setCode(code);
        coupon.setType(req.type());
        if (req.type() == CouponType.PERCENT && (req.value().compareTo(BigDecimal.ONE) < 0
                || req.value().compareTo(BigDecimal.valueOf(100)) > 0)) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "value", "Phần trăm giảm từ 1 đến 100");
        }
        if (req.type() == CouponType.FIXED && req.value().compareTo(BigDecimal.ONE) < 0) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "value", "Số tiền giảm phải lớn hơn 0");
        }
        coupon.setValue(req.value());
        coupon.setMinOrder(req.minOrder() == null ? BigDecimal.ZERO : req.minOrder());
        coupon.setExpiresAt(req.expiresAt());
        coupon.setUsageLimit(req.usageLimit());
        coupon.setActive(req.active() == null || req.active());
    }
}
