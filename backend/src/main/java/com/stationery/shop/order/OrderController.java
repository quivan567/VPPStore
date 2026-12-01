package com.stationery.shop.order;

import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.cart.CartService;
import com.stationery.shop.coupon.CouponService;
import com.stationery.shop.dto.OrderDto;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Dat hang + lich su don hang cua khach. /api/orders/** da yeu cau dang nhap trong SecurityConfig. */
@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;
    private final CartService cartService;
    private final CouponService coupons;
    private final CurrentUser currentUser;

    public OrderController(OrderService orderService, CartService cartService, CouponService coupons,
                           CurrentUser currentUser) {
        this.orderService = orderService;
        this.cartService = cartService;
        this.coupons = coupons;
        this.currentUser = currentUser;
    }

    public record CouponPreviewRequest(String code) {
    }

    public record CouponPreviewResponse(String code, java.math.BigDecimal discount, java.math.BigDecimal payable,
                                        java.math.BigDecimal subtotal) {
    }

    @PostMapping("/coupon-preview")
    public CouponPreviewResponse preview(@RequestBody CouponPreviewRequest body, HttpSession session) {
        var cart = cartService.getCart(session);
        var quote = coupons.preview(body == null ? null : body.code(), cart.totalAmount(), currentUser.requireId());
        return new CouponPreviewResponse(quote.code(), quote.discount(), quote.payable(), cart.totalAmount());
    }

    @PostMapping("/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDto checkout(@Valid @RequestBody CheckoutRequest request, HttpSession session) {
        return orderService.checkout(request, session);
    }

    @GetMapping("/my")
    public List<OrderDto> myOrders() {
        return orderService.myOrders();
    }

    @GetMapping("/my/{id}")
    public OrderDto myOrder(@PathVariable Long id) {
        return orderService.myOrder(id);
    }
}
