package com.stationery.shop.coupon;

import com.stationery.shop.config.ApiException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CouponServiceTest {

    @Mock
    CouponRepository coupons;

    @InjectMocks
    CouponService service;

    @Test
    void giamPhanTramLamTronXuongDong() {
        Coupon coupon = new Coupon();
        coupon.setCode("GIAM10");
        coupon.setType(CouponType.PERCENT);
        coupon.setValue(new BigDecimal("10"));
        coupon.setMinOrder(BigDecimal.ZERO);
        coupon.setActive(true);
        when(coupons.findByCodeIgnoreCase("GIAM10")).thenReturn(Optional.of(coupon));

        CouponService.Quote quote = service.preview("giam10", new BigDecimal("155000"));

        assertEquals(new BigDecimal("15500"), quote.discount());
        assertEquals(new BigDecimal("139500"), quote.payable());
    }

    @Test
    void maKhongTonTai() {
        when(coupons.findByCodeIgnoreCase("SAI")).thenReturn(Optional.empty());

        ApiException ex = assertThrows(ApiException.class, () -> service.preview("SAI", new BigDecimal("10000")));

        assertEquals(400, ex.getStatus().value());
    }
}
