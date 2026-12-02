package com.stationery.shop.order;

import com.stationery.shop.admin.product.AdminProductController;
import com.stationery.shop.admin.product.AdminProductService;
import com.stationery.shop.auth.AppUserDetails;
import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.cart.CartService;
import com.stationery.shop.catalog.ProductImageStorage;
import com.stationery.shop.config.ApiExceptionHandler;
import com.stationery.shop.config.SecurityConfig;
import org.springframework.boot.security.autoconfigure.web.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import com.stationery.shop.coupon.CouponService;
import com.stationery.shop.entity.Role;
import com.stationery.shop.entity.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {OrderController.class, AdminProductController.class})
@AutoConfigureMockMvc
@Import({SecurityConfig.class, ApiExceptionHandler.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
@TestPropertySource(properties = "app.cors.allowed-origins=http://localhost:5173")
class ApiHttpStatusTest {

    @Autowired
    MockMvc mvc;

    @MockitoBean
    OrderService orderService;
    @MockitoBean
    CartService cartService;
    @MockitoBean
    CouponService couponService;
    @MockitoBean
    CurrentUser currentUser;
    @MockitoBean
    AdminProductService adminProductService;
    @MockitoBean
    ProductImageStorage productImageStorage;

    @Test
    void datHangKhiChuaDangNhapTra401() throws Exception {
        mvc.perform(post("/api/orders/checkout")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void khachXoaSanPhamTra403() throws Exception {
        mvc.perform(delete("/api/admin/products/1").with(authentication(customer())))
                .andExpect(status().isForbidden());
    }

    @Test
    void bodyDatHangSaiDinhDangTra400() throws Exception {
        mvc.perform(post("/api/orders/checkout")
                        .with(user("an").roles("CUSTOMER"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"recipientName":"","phone":"12","shippingAddress":""}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors").exists());
    }

    private static UsernamePasswordAuthenticationToken customer() {
        User user = new User();
        user.setId(2L);
        user.setEmail("an@gmail.com");
        user.setPassword("x");
        user.setFullName("An");
        user.setRole(Role.CUSTOMER);
        user.setStatus(true);
        AppUserDetails details = new AppUserDetails(user);
        return UsernamePasswordAuthenticationToken.authenticated(details, null, details.getAuthorities());
    }
}
