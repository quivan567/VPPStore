package com.stationery.shop.order;

import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.cart.CartService;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.config.ApiExceptionHandler;
import com.stationery.shop.config.SecurityConfig;
import com.stationery.shop.coupon.CouponService;
import com.stationery.shop.dto.OrderDto;
import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.User;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.security.autoconfigure.web.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.math.BigDecimal;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.startsWith;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Test tang web cua OrderController: phan quyen (SecurityConfig that), validation CheckoutRequest,
 * ma trang thai va dinh dang JSON loi cua ApiExceptionHandler. OrderService va cac bean phu thuoc deu mock.
 * Cau hinh @Import giong ApiHttpStatusTest (cach chay duoc voi Spring Boot 4).
 */
@WebMvcTest(OrderController.class)
@AutoConfigureMockMvc
@Import({SecurityConfig.class, ApiExceptionHandler.class, ServletWebSecurityAutoConfiguration.class,
        SecurityFilterAutoConfiguration.class})
@TestPropertySource(properties = "app.cors.allowed-origins=http://localhost:5173")
class OrderControllerTest {

    private static final String VALID_BODY = """
            {"recipientName":"An","phone":"0900000001","shippingAddress":"1 Võ Văn Ngân","paymentMethod":"COD"}
            """;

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

    @Test
    void c1_checkoutChuaDangNhapTra401() throws Exception {
        // given: khong co user dang nhap

        // when
        var result = mvc.perform(post("/api/orders/checkout")
                .contentType(MediaType.APPLICATION_JSON)
                .content(VALID_BODY));

        // then: SecurityConfig chan truoc khi vao controller
        result.andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Vui lòng đăng nhập để tiếp tục"));
        verifyNoInteractions(orderService);
    }

    @Test
    void c2_thieuTenNguoiNhanTra400() throws Exception {
        // given
        String body = """
                {"phone":"0900000001","shippingAddress":"1 Võ Văn Ngân"}
                """;

        // when
        var result = mvc.perform(checkout(body));

        // then
        result.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.recipientName").value("Vui lòng nhập họ tên người nhận"));
        verifyNoInteractions(orderService);
    }

    @Test
    void c3_soDienThoaiSaiDinhDangTra400() throws Exception {
        // given: khong bat dau bang 0
        String body = """
                {"recipientName":"An","phone":"1234567890","shippingAddress":"1 Võ Văn Ngân"}
                """;

        // when
        var result = mvc.perform(checkout(body));

        // then
        result.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.phone").exists());
        verifyNoInteractions(orderService);
    }

    @Test
    void c4_maGiamGiaDaiHon30KyTuTra400() throws Exception {
        // given
        String body = """
                {"recipientName":"An","phone":"0900000001","shippingAddress":"1 Võ Văn Ngân","couponCode":"%s"}
                """.formatted("A".repeat(31));

        // when
        var result = mvc.perform(checkout(body));

        // then
        result.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.couponCode").value("Mã giảm giá tối đa 30 ký tự"));
        verifyNoInteractions(orderService);
    }

    @Test
    void c4b_phuongThucThanhToanKhongHopLeTra400() throws Exception {
        // given
        String body = """
                {"recipientName":"An","phone":"0900000001","shippingAddress":"1 Võ Văn Ngân","paymentMethod":"MOMO"}
                """;

        // when
        var result = mvc.perform(checkout(body));

        // then
        result.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.paymentMethod").value("Phương thức thanh toán không hợp lệ"));
        verifyNoInteractions(orderService);
    }

    @Test
    void c5_bodyHopLeTra201KemDon() throws Exception {
        // given
        when(orderService.checkout(any(CheckoutRequest.class), any())).thenReturn(sampleOrder());

        // when
        var result = mvc.perform(checkout(VALID_BODY));

        // then
        result.andExpect(status().isCreated())
                .andExpect(jsonPath("$.orderCode").value("VPP-20261202-0007"))
                .andExpect(jsonPath("$.orderStatus").value("PENDING"));
    }

    @Test
    void c6_serviceBaoHetHangTra400DungDinhDang() throws Exception {
        // given
        when(orderService.checkout(any(CheckoutRequest.class), any()))
                .thenThrow(new ApiException(HttpStatus.BAD_REQUEST, "Sản phẩm \"Bút bi\" đã hết hàng"));

        // when
        var result = mvc.perform(checkout(VALID_BODY));

        // then
        result.andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Sản phẩm \"Bút bi\" đã hết hàng"));
    }

    @Test
    void c7_xemDonCuaNguoiKhacTra404() throws Exception {
        // given
        when(orderService.myOrder(55L))
                .thenThrow(new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));

        // when
        var result = mvc.perform(get("/api/orders/my/55").with(user("an").roles("CUSTOMER")));

        // then
        result.andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Không tìm thấy đơn hàng"));
    }

    @Test
    void huyDonYeuCauDangNhap() throws Exception {
        mvc.perform(post("/api/orders/my/7/cancel")).andExpect(status().isUnauthorized());
        verifyNoInteractions(orderService);
    }

    @Test
    void huyDonDaXacNhanTra409() throws Exception {
        when(orderService.cancelMyOrder(7L))
                .thenThrow(new ApiException(HttpStatus.CONFLICT, "Bạn chỉ có thể hủy đơn khi cửa hàng chưa xác nhận"));

        mvc.perform(post("/api/orders/my/7/cancel").with(user("an").roles("CUSTOMER")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.message").value("Bạn chỉ có thể hủy đơn khi cửa hàng chưa xác nhận"));
    }

    // ===================== Hoa don PDF =====================

    @Test
    void c8_xemHoaDonTra200PdfInlineKemTenFile() throws Exception {
        // given
        byte[] pdf = "%PDF-1.7 mau".getBytes(java.nio.charset.StandardCharsets.US_ASCII);
        when(orderService.invoice(7L)).thenReturn(new OrderService.Invoice("hoa-don-VPP-20261202-0007.pdf", pdf));

        // when
        var result = mvc.perform(get("/api/orders/my/7/invoice").with(user("an").roles("CUSTOMER")));

        // then: inline -> trinh duyet mo PDF trong tab, van giu ten file khi luu
        result.andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, startsWith("inline")))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION,
                        containsString("hoa-don-VPP-20261202-0007.pdf")))
                .andExpect(content().bytes(pdf));
    }

    @Test
    void c9_taiHoaDonChuaDangNhapTra401() throws Exception {
        // given: khong co user dang nhap

        // when
        var result = mvc.perform(get("/api/orders/my/7/invoice"));

        // then
        result.andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Vui lòng đăng nhập để tiếp tục"));
        verifyNoInteractions(orderService);
    }

    @Test
    void c10_hoaDonKhongPhaiCuaMinhTra404Json() throws Exception {
        // given
        when(orderService.invoice(55L))
                .thenThrow(new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));

        // when
        var result = mvc.perform(get("/api/orders/my/55/invoice").with(user("an").roles("CUSTOMER")));

        // then
        result.andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Không tìm thấy đơn hàng"));
    }

    @Test
    void hoaDonChuaThanhToanTra409JsonKhiClientYeuCauPdf() throws Exception {
        when(orderService.invoice(7L))
                .thenThrow(new ApiException(HttpStatus.CONFLICT, "Đơn hàng chưa thanh toán, chưa thể xuất hóa đơn"));

        mvc.perform(get("/api/orders/my/7/invoice")
                        .accept(MediaType.APPLICATION_PDF)
                        .with(user("an").roles("CUSTOMER")))
                .andExpect(status().isConflict())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.message").value("Đơn hàng chưa thanh toán, chưa thể xuất hóa đơn"));
    }

    private static MockHttpServletRequestBuilder checkout(String body) {
        return post("/api/orders/checkout")
                .with(user("an").roles("CUSTOMER"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body);
    }

    private static OrderDto sampleOrder() {
        User u = new User();
        u.setId(9L);
        Order o = new Order();
        o.setId(7L);
        o.setUser(u);
        o.setOrderCode("VPP-20261202-0007");
        o.setRecipientName("An");
        o.setPhone("0900000001");
        o.setShippingAddress("1 Võ Văn Ngân");
        o.setTotalAmount(new BigDecimal("30000"));
        return OrderDto.forCustomer(o, null);
    }
}
