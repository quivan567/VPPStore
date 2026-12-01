package com.stationery.shop.coupon;

import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.cart.CartService;
import com.stationery.shop.coupon.CouponDtos.AvailableCouponDto;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** API ma giam gia cho khach dang dang nhap. userId lay tu session, khong nhan tu client. */
@RestController
@RequestMapping("/api/coupons")
public class CustomerCouponController {

    private final CouponService coupons;
    private final CartService cartService;
    private final CurrentUser currentUser;

    public CustomerCouponController(CouponService coupons, CartService cartService, CurrentUser currentUser) {
        this.coupons = coupons;
        this.cartService = cartService;
        this.currentUser = currentUser;
    }

    @GetMapping("/available")
    public List<AvailableCouponDto> available(HttpSession session) {
        Long userId = currentUser.requireId();
        return coupons.listForCustomer(userId, cartService.getCart(session).totalAmount());
    }
}
