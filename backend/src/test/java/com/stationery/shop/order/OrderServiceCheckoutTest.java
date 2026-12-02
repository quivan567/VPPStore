package com.stationery.shop.order;

import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.cart.CartDtos.CartDto;
import com.stationery.shop.cart.CartService;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.coupon.CouponService;
import com.stationery.shop.entity.User;
import com.stationery.shop.notification.NotificationService;
import com.stationery.shop.payment.VnPayProperties;
import com.stationery.shop.repository.OrderRepository;
import com.stationery.shop.repository.OrderStatusLogRepository;
import com.stationery.shop.repository.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OrderServiceCheckoutTest {

    @Mock OrderRepository orders;
    @Mock OrderStatusLogRepository statusLogs;
    @Mock ProductRepository products;
    @Mock CartService cartService;
    @Mock CurrentUser currentUser;
    @Mock ApplicationEventPublisher events;
    @Mock CouponService coupons;
    @Mock NotificationService notifications;

    OrderService service;

    @BeforeEach
    void setUp() {
        VnPayProperties vnPay = new VnPayProperties("", "", "https://sandbox.vnpayment.vn/paymentv2/vpcpay.html",
                "http://localhost:5173/payment/vnpay-return", 15, 30);
        service = new OrderService(orders, statusLogs, products, cartService, currentUser, events, vnPay, coupons,
                notifications);
    }

    @Test
    void gioTrongThi400() {
        when(currentUser.requireEntity()).thenReturn(new User());
        when(cartService.getCart(null)).thenReturn(new CartDto(List.of(), 0, BigDecimal.ZERO));

        CheckoutRequest req = new CheckoutRequest("An", "0900000001", "1 Vo Van Ngan", null, "COD", null);
        ApiException ex = assertThrows(ApiException.class, () -> service.checkout(req, null));

        assertEquals(400, ex.getStatus().value());
    }

    @Test
    void vnpayChuaCauHinhThi400() {
        when(currentUser.requireEntity()).thenReturn(new User());

        CheckoutRequest req = new CheckoutRequest("An", "0900000001", "1 Vo Van Ngan", null, "VNPAY", null);
        ApiException ex = assertThrows(ApiException.class, () -> service.checkout(req, null));

        assertEquals(400, ex.getStatus().value());
    }
}
