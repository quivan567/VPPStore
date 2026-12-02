package com.stationery.shop.coupon;

import com.stationery.shop.config.ApiException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static com.stationery.shop.coupon.CouponDtos.AvailabilityStatus.*;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CouponServiceTest {

    @Mock
    CouponRepository coupons;

    @Mock
    CouponUsageRepository usages;

    @InjectMocks
    CouponService service;

    @Test
    void listForCustomerUsesCartTotalAndCouponUsage() {
        Coupon available = coupon(1L, "GIAM10", 50000);
        Coupon minimumNotMet = coupon(2L, "DON100K", 100000);
        Coupon used = coupon(3L, "DADUNG", 0);
        Coupon exhausted = coupon(4L, "HETLUOT", 0);
        exhausted.setUsageLimit(1);
        exhausted.setUsedCount(1);
        Coupon disabled = coupon(5L, "DANGTAT", 0);
        disabled.setActive(false);
        Coupon expired = coupon(6L, "HETHAN", 0);
        expired.setExpiresAt(LocalDateTime.now().minusDays(1));
        when(coupons.findAllByOrderByIdDesc()).thenReturn(List.of(expired, disabled, exhausted, used, minimumNotMet, available));
        when(usages.findCouponIdsByUserId(9L)).thenReturn(Set.of(3L));

        var result = service.listForCustomer(9L, BigDecimal.valueOf(82000));

        assertEquals(List.of("GIAM10", "DON100K", "DADUNG", "HETLUOT"),
                result.stream().map(CouponDtos.AvailableCouponDto::code).toList());
        assertEquals(List.of(AVAILABLE, MIN_ORDER_NOT_MET, USED, EXHAUSTED),
                result.stream().map(CouponDtos.AvailableCouponDto::status).toList());
        assertEquals(BigDecimal.valueOf(8200), result.getFirst().discountPreview());
    }

    private static Coupon coupon(Long id, String code, long minOrder) {
        Coupon coupon = new Coupon();
        coupon.setId(id);
        coupon.setCode(code);
        coupon.setType(CouponType.PERCENT);
        coupon.setValue(BigDecimal.TEN);
        coupon.setMinOrder(BigDecimal.valueOf(minOrder));
        coupon.setActive(true);
        return coupon;
    }

    @Test
    void giamPhanTramLamTronXuongDong() {
        Coupon coupon = new Coupon();
        coupon.setId(1L);
        coupon.setCode("GIAM10");
        coupon.setType(CouponType.PERCENT);
        coupon.setValue(new BigDecimal("10"));
        coupon.setMinOrder(BigDecimal.ZERO);
        coupon.setActive(true);
        when(coupons.findByCodeIgnoreCase("GIAM10")).thenReturn(Optional.of(coupon));
        when(usages.existsByCouponIdAndUserId(1L, 9L)).thenReturn(false);

        CouponService.Quote quote = service.preview("giam10", new BigDecimal("155000"), 9L);

        assertEquals(new BigDecimal("15500"), quote.discount());
        assertEquals(new BigDecimal("139500"), quote.payable());
    }

    @Test
    void maKhongTonTai() {
        when(coupons.findByCodeIgnoreCase("SAI")).thenReturn(Optional.empty());

        ApiException ex = assertThrows(ApiException.class,
                () -> service.preview("SAI", new BigDecimal("10000"), 9L));

        assertEquals(400, ex.getStatus().value());
    }

    @Test
    void daDungMaThiKhongPreview() {
        Coupon coupon = new Coupon();
        coupon.setId(1L);
        coupon.setCode("GIAM10");
        coupon.setType(CouponType.PERCENT);
        coupon.setValue(new BigDecimal("10"));
        coupon.setMinOrder(BigDecimal.ZERO);
        coupon.setActive(true);
        when(coupons.findByCodeIgnoreCase("GIAM10")).thenReturn(Optional.of(coupon));
        when(usages.existsByCouponIdAndUserId(1L, 9L)).thenReturn(true);

        ApiException ex = assertThrows(ApiException.class,
                () -> service.preview("GIAM10", new BigDecimal("155000"), 9L));

        assertEquals(400, ex.getStatus().value());
    }
}
