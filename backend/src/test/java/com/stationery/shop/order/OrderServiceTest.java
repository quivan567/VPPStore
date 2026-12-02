package com.stationery.shop.order;

import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.cart.CartDtos.CartDto;
import com.stationery.shop.cart.CartDtos.CartItemDto;
import com.stationery.shop.cart.CartService;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.coupon.CouponService;
import com.stationery.shop.dto.OrderDto;
import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.OrderItem;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.OrderStatusLog;
import com.stationery.shop.entity.PaymentStatus;
import com.stationery.shop.entity.Product;
import com.stationery.shop.entity.User;
import com.stationery.shop.notification.NotificationService;
import com.stationery.shop.payment.VnPayProperties;
import com.stationery.shop.repository.OrderRepository;
import com.stationery.shop.repository.OrderStatusLogRepository;
import com.stationery.shop.repository.ProductRepository;
import com.stationery.shop.repository.ProductRepository.ProductPrice;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Unit test OrderService (checkout + lich su don). Mock toan bo repository va service phu thuoc, khong can DB.
 * Rollback that (tru kho, luu don) do @Transactional lo, o day chi kiem tra loi duoc nem ra va cac buoc sau khong chay.
 */
@ExtendWith(MockitoExtension.class)
class OrderServiceTest {

    private static final Long USER_ID = 9L;
    private static final Long ORDER_ID = 7L;

    @Mock OrderRepository orders;
    @Mock OrderStatusLogRepository statusLogs;
    @Mock ProductRepository products;
    @Mock CartService cartService;
    @Mock CurrentUser currentUser;
    @Mock ApplicationEventPublisher events;
    @Mock CouponService coupons;
    @Mock NotificationService notifications;

    /** VNPay tat (chua dien TMN code / hash secret): chi cho COD. */
    OrderService service;
    /** VNPay bat: dung cho cac test nhanh VNPAY. */
    OrderService vnPayService;

    User user;

    @BeforeEach
    void setUp() {
        VnPayProperties tat = new VnPayProperties("", "", null, null, 15, 30);
        VnPayProperties bat = new VnPayProperties("TMNTEST", "SECRETTEST", null, null, 15, 30);
        service = new OrderService(orders, statusLogs, products, cartService, currentUser, events, tat, coupons,
                notifications);
        vnPayService = new OrderService(orders, statusLogs, products, cartService, currentUser, events, bat, coupons,
                notifications);

        user = new User();
        user.setId(USER_ID);
        user.setEmail("an@gmail.com");
    }

    // ===================== Checkout =====================

    @Test
    void yeuCauXacNhanLaiNeuGiaKhuyenMaiDaThayDoi() {
        ProductPrice livePrice = new ProductPrice() {
            public Long getProductId() { return 1L; }
            public BigDecimal getEffectivePrice() { return new BigDecimal("8000"); }
        };
        when(currentUser.requireEntity()).thenReturn(user);
        when(cartService.getCart(null)).thenReturn(cart(cartItem(1L, 1, "6000")));
        when(products.findEffectivePrices(eq(List.of(1L)), any())).thenReturn(List.of(livePrice));
        when(products.findActiveById(1L)).thenReturn(Optional.of(product(1L, "Bút bi", "10000")));
        when(products.decreaseStock(1L, 1)).thenReturn(1);

        CheckoutRequest req = new CheckoutRequest("An", "0900000001", "1 Võ Văn Ngân", null, "COD",
                null, new BigDecimal("6000"));
        ApiException error = assertThrows(ApiException.class, () -> service.checkout(req, null));

        assertEquals(409, error.getStatus().value());
        assertTrue(error.getErrors().containsKey("expectedTotal"));
        assertNoSideEffectsAfterFailure();
    }

    @Test
    void s1_gioRongThi400VaKhongTruKho() {
        // given
        when(currentUser.requireEntity()).thenReturn(user);
        when(cartService.getCart(null)).thenReturn(cart());

        // when
        ApiException ex = assertThrows(ApiException.class, () -> service.checkout(request("COD", null), null));

        // then
        assertEquals(400, ex.getStatus().value());
        assertEquals("Giỏ hàng đang trống", ex.getMessage());
        verifyNoInteractions(products);
        verify(orders, never()).saveAndFlush(any());
        verify(events, never()).publishEvent(any());
    }

    @Test
    void s2a_hetHangMotPhanThiBaoSoLuongConLai() {
        // given
        when(currentUser.requireEntity()).thenReturn(user);
        when(cartService.getCart(null)).thenReturn(cart(cartItem(1L, 3, "10000")));
        when(products.findActiveById(1L)).thenReturn(Optional.of(product(1L, "Bút bi", "10000")));
        when(products.decreaseStock(1L, 3)).thenReturn(0);
        when(products.findQuantityById(1L)).thenReturn(Optional.of(2));

        // when
        ApiException ex = assertThrows(ApiException.class, () -> service.checkout(request("COD", null), null));

        // then
        assertEquals(400, ex.getStatus().value());
        assertTrue(ex.getMessage().contains("chỉ còn 2"), ex.getMessage());
        assertNoSideEffectsAfterFailure();
    }

    @Test
    void s2b_tonKhoBangKhongThiBaoHetHang() {
        // given
        when(currentUser.requireEntity()).thenReturn(user);
        when(cartService.getCart(null)).thenReturn(cart(cartItem(1L, 1, "10000")));
        when(products.findActiveById(1L)).thenReturn(Optional.of(product(1L, "Bút bi", "10000")));
        when(products.decreaseStock(1L, 1)).thenReturn(0);
        when(products.findQuantityById(1L)).thenReturn(Optional.of(0));

        // when
        ApiException ex = assertThrows(ApiException.class, () -> service.checkout(request("COD", null), null));

        // then
        assertEquals(400, ex.getStatus().value());
        assertTrue(ex.getMessage().contains("đã hết hàng"), ex.getMessage());
        assertNoSideEffectsAfterFailure();
    }

    @Test
    void s2c_sanPhamNgungBanThi400VaKhongTruKho() {
        // given
        when(currentUser.requireEntity()).thenReturn(user);
        when(cartService.getCart(null)).thenReturn(cart(cartItem(1L, 1, "10000")));
        when(products.findActiveById(1L)).thenReturn(Optional.empty());

        // when
        ApiException ex = assertThrows(ApiException.class, () -> service.checkout(request("COD", null), null));

        // then
        assertEquals(400, ex.getStatus().value());
        assertTrue(ex.getMessage().contains("đã ngừng bán"), ex.getMessage());
        verify(products, never()).decreaseStock(anyLong(), anyInt());
        assertNoSideEffectsAfterFailure();
    }

    @Test
    void s3_giaLayTuDbKhongTinGiaTrongGio() {
        // given: gio ghi gia 1.000d nhung DB la 15.000d
        when(currentUser.requireEntity()).thenReturn(user);
        when(cartService.getCart(null)).thenReturn(cart(cartItem(1L, 2, "1000")));
        when(products.findActiveById(1L)).thenReturn(Optional.of(product(1L, "Bút bi", "15000")));
        when(products.decreaseStock(1L, 2)).thenReturn(1);
        stubSaveAssignsId();

        // when
        service.checkout(request("COD", null), null);

        // then
        Order saved = captureSavedOrder();
        OrderItem item = saved.getItems().getFirst();
        assertEquals(new BigDecimal("15000"), item.getUnitPrice());
        assertEquals(new BigDecimal("30000"), item.getSubtotal());
        assertEquals(new BigDecimal("30000"), saved.getTotalAmount());
    }

    @Test
    void s4_truKhoTheoThuTuProductIdTangDan() {
        // given: gio co san pham 5, 2, 9 (khong theo thu tu)
        when(currentUser.requireEntity()).thenReturn(user);
        when(cartService.getCart(null)).thenReturn(cart(
                cartItem(5L, 1, "10000"), cartItem(2L, 1, "10000"), cartItem(9L, 1, "10000")));
        for (long id : new long[]{5L, 2L, 9L}) {
            when(products.findActiveById(id)).thenReturn(Optional.of(product(id, "SP " + id, "10000")));
        }
        when(products.decreaseStock(anyLong(), anyInt())).thenReturn(1);
        stubSaveAssignsId();

        // when
        service.checkout(request("COD", null), null);

        // then: khoa dong products theo cung thu tu -> tranh deadlock
        InOrder order = inOrder(products);
        order.verify(products).decreaseStock(2L, 1);
        order.verify(products).decreaseStock(5L, 1);
        order.verify(products).decreaseStock(9L, 1);
    }

    @Test
    void s5_datHangCodThanhCong() {
        // given
        when(currentUser.requireEntity()).thenReturn(user);
        when(cartService.getCart(null)).thenReturn(cart(cartItem(1L, 2, "15000")));
        when(products.findActiveById(1L)).thenReturn(Optional.of(product(1L, "Bút bi", "15000")));
        when(products.decreaseStock(1L, 2)).thenReturn(1);
        stubSaveAssignsId();

        // when
        OrderDto dto = service.checkout(request("COD", null), null);

        // then: trang thai don
        Order saved = captureSavedOrder();
        assertEquals(OrderStatus.PENDING, saved.getOrderStatus());
        assertEquals(PaymentStatus.UNPAID, saved.getPaymentStatus());
        assertEquals("COD", saved.getPaymentMethod());
        assertNull(saved.getPaymentDeadline());
        assertTrue(saved.getOrderCode().matches("VPP-\\d{8}-0007"), saved.getOrderCode());
        assertEquals(saved.getOrderCode(), dto.orderCode());

        // then: event gui mail dung thong tin
        ArgumentCaptor<OrderPlacedEvent> event = ArgumentCaptor.forClass(OrderPlacedEvent.class);
        verify(events).publishEvent(event.capture());
        assertEquals(ORDER_ID, event.getValue().orderId());
        assertEquals(saved.getOrderCode(), event.getValue().orderCode());
        assertEquals("an@gmail.com", event.getValue().email());
        assertEquals(new BigDecimal("30000"), event.getValue().totalAmount());
        assertEquals("COD", event.getValue().paymentMethod());

        // then: log trang thai, thong bao, xoa gio
        ArgumentCaptor<OrderStatusLog> log = ArgumentCaptor.forClass(OrderStatusLog.class);
        verify(statusLogs).save(log.capture());
        assertEquals(OrderStatus.PENDING, log.getValue().getToStatus());
        verify(notifications).notifyOrderPlaced(saved);
        verify(cartService).clearCart(null);
    }

    @Test
    void s6_coMaGiamGiaHopLeThiConsumeSauKhiLuuDon() {
        // given: tong goc 30.000d, ma giam 5.000d
        when(currentUser.requireEntity()).thenReturn(user);
        when(cartService.getCart(null)).thenReturn(cart(cartItem(1L, 2, "15000")));
        when(products.findActiveById(1L)).thenReturn(Optional.of(product(1L, "Bút bi", "15000")));
        when(products.decreaseStock(1L, 2)).thenReturn(1);
        when(coupons.preview("giam10", new BigDecimal("30000"), USER_ID))
                .thenReturn(new CouponService.Quote("GIAM10", new BigDecimal("5000"), new BigDecimal("25000")));
        stubSaveAssignsId();

        // when
        service.checkout(request("COD", "giam10"), null);

        // then: consume goi SAU saveAndFlush (can order id), voi tong goc
        Order saved = captureSavedOrder();
        InOrder order = inOrder(orders, coupons);
        order.verify(coupons).preview("giam10", new BigDecimal("30000"), USER_ID);
        order.verify(orders).saveAndFlush(saved);
        order.verify(coupons).consume("GIAM10", new BigDecimal("30000"), user, saved);
        assertEquals(new BigDecimal("25000"), saved.getTotalAmount());
        assertEquals(new BigDecimal("5000"), saved.getDiscountAmount());
        assertEquals("GIAM10", saved.getCouponCode());
    }

    @Test
    void s7_maGiamGiaKhongHopLeThiKhongLuuDon() {
        // given
        when(currentUser.requireEntity()).thenReturn(user);
        when(cartService.getCart(null)).thenReturn(cart(cartItem(1L, 1, "15000")));
        when(products.findActiveById(1L)).thenReturn(Optional.of(product(1L, "Bút bi", "15000")));
        when(products.decreaseStock(1L, 1)).thenReturn(1);
        ApiException invalid = ApiException.field(org.springframework.http.HttpStatus.BAD_REQUEST, "couponCode",
                "Mã giảm giá không tồn tại");
        when(coupons.preview("SAI", new BigDecimal("15000"), USER_ID)).thenThrow(invalid);

        // when
        ApiException ex = assertThrows(ApiException.class, () -> service.checkout(request("COD", "SAI"), null));

        // then: loi nem ra nguyen ven; decreaseStock da chay nhung @Transactional se rollback
        assertSame(invalid, ex);
        verify(coupons, never()).consume(any(), any(), any(), any());
        assertNoSideEffectsAfterFailure();
    }

    @Test
    void s8_vnPaySoTienSauGiamDuoi1000Thi400() {
        // given
        when(currentUser.requireEntity()).thenReturn(user);
        when(cartService.getCart(null)).thenReturn(cart(cartItem(1L, 1, "5000")));
        when(products.findActiveById(1L)).thenReturn(Optional.of(product(1L, "Bút bi", "5000")));
        when(products.decreaseStock(1L, 1)).thenReturn(1);
        when(coupons.preview("GIAM", new BigDecimal("5000"), USER_ID))
                .thenReturn(new CouponService.Quote("GIAM", new BigDecimal("4500"), new BigDecimal("500")));

        // when
        ApiException ex = assertThrows(ApiException.class,
                () -> vnPayService.checkout(request("VNPAY", "GIAM"), null));

        // then
        assertEquals(400, ex.getStatus().value());
        assertTrue(ex.getMessage().contains("chưa đủ để thanh toán VNPay"), ex.getMessage());
        assertNoSideEffectsAfterFailure();
    }

    @Test
    void s8b_vnPayDuTienThiCoHanThanhToan() {
        // given
        when(currentUser.requireEntity()).thenReturn(user);
        when(cartService.getCart(null)).thenReturn(cart(cartItem(1L, 1, "15000")));
        when(products.findActiveById(1L)).thenReturn(Optional.of(product(1L, "Bút bi", "15000")));
        when(products.decreaseStock(1L, 1)).thenReturn(1);
        stubSaveAssignsId();

        // when
        OrderDto dto = vnPayService.checkout(request("VNPAY", null), null);

        // then
        Order saved = captureSavedOrder();
        assertEquals("VNPAY", saved.getPaymentMethod());
        assertNotNull(saved.getPaymentDeadline());
        assertEquals(saved.getPaymentDeadline(), dto.paymentDeadline());
    }

    @Test
    void s9_consumeLoiThiNemRaVaKhongXoaGio() {
        // given: preview hop le nhung luc consume ma vua het luot
        when(currentUser.requireEntity()).thenReturn(user);
        when(cartService.getCart(null)).thenReturn(cart(cartItem(1L, 1, "15000")));
        when(products.findActiveById(1L)).thenReturn(Optional.of(product(1L, "Bút bi", "15000")));
        when(products.decreaseStock(1L, 1)).thenReturn(1);
        when(coupons.preview("GIAM10", new BigDecimal("15000"), USER_ID))
                .thenReturn(new CouponService.Quote("GIAM10", new BigDecimal("1500"), new BigDecimal("13500")));
        stubSaveAssignsId();
        ApiException exhausted = ApiException.field(org.springframework.http.HttpStatus.BAD_REQUEST, "couponCode",
                "Mã giảm giá đã hết lượt dùng");
        when(coupons.consume(eq("GIAM10"), eq(new BigDecimal("15000")), eq(user), any(Order.class)))
                .thenThrow(exhausted);

        // when
        ApiException ex = assertThrows(ApiException.class, () -> service.checkout(request("COD", "GIAM10"), null));

        // then: loi lot ra ngoai de @Transactional rollback ca don da saveAndFlush
        assertSame(exhausted, ex);
        verify(statusLogs, never()).save(any());
        verify(events, never()).publishEvent(any());
        verify(notifications, never()).notifyOrderPlaced(any());
        verify(cartService, never()).clearCart(any());
    }

    // ===================== Lich su don =====================

    @Test
    void h1_danhSachDonChiTheoUserDangDangNhap() {
        // given
        when(currentUser.requireId()).thenReturn(USER_ID);
        when(orders.findByUserIdOrderByOrderDateDescIdDesc(USER_ID))
                .thenReturn(List.of(existingOrder(12L), existingOrder(11L)));

        // when
        List<OrderDto> result = service.myOrders();

        // then: thu tu "moi nhat truoc" nam trong ten method repository, giu nguyen thu tu tra ve
        verify(orders).findByUserIdOrderByOrderDateDescIdDesc(USER_ID);
        assertEquals(List.of(12L, 11L), result.stream().map(OrderDto::id).toList());
    }

    @Test
    void h2_donCuaNguoiKhacThi404VaTruyVanTheoUserDangDangNhap() {
        // given: don 55 thuoc user khac -> truy van theo (55, 9) khong ra ket qua
        when(currentUser.requireId()).thenReturn(USER_ID);
        when(orders.findByIdAndUserId(55L, USER_ID)).thenReturn(Optional.empty());

        // when
        ApiException ex = assertThrows(ApiException.class, () -> service.myOrder(55L));

        // then: 404 (khong phai 403) de khong lo don ton tai
        assertEquals(404, ex.getStatus().value());
        verify(orders).findByIdAndUserId(55L, USER_ID);
        verify(orders, never()).findById(any());
    }

    @Test
    void h3_donKhongTonTaiThi404() {
        // given
        when(currentUser.requireId()).thenReturn(USER_ID);
        when(orders.findByIdAndUserId(999999L, USER_ID)).thenReturn(Optional.empty());

        // when
        ApiException ex = assertThrows(ApiException.class, () -> service.myOrder(999999L));

        // then
        assertEquals(404, ex.getStatus().value());
        assertEquals("Không tìm thấy đơn hàng", ex.getMessage());
    }

    @Test
    void h4_donCuaMinhThiTraChiTiet() {
        // given
        when(currentUser.requireId()).thenReturn(USER_ID);
        when(orders.findByIdAndUserId(12L, USER_ID)).thenReturn(Optional.of(existingOrder(12L)));

        // when
        OrderDto dto = service.myOrder(12L);

        // then
        assertEquals(12L, dto.id());
        assertEquals(1, dto.items().size());
    }

    @ParameterizedTest
    @CsvSource({"COD, UNPAID", "VNPAY, UNPAID", "VNPAY, PAID"})
    void khachHuyDonChoXacNhanChiHoanKhoVaMaMotLan(String method, PaymentStatus paymentStatus) {
        Order order = existingOrder(12L);
        order.setPaymentMethod(method);
        order.setPaymentStatus(paymentStatus);
        when(currentUser.requireId()).thenReturn(USER_ID);
        when(orders.findForUpdateByIdAndUserId(12L, USER_ID)).thenReturn(Optional.of(order));

        OrderDto cancelled = service.cancelMyOrder(12L);
        OrderDto retried = service.cancelMyOrder(12L);

        assertEquals(OrderStatus.CANCELLED, cancelled.orderStatus());
        assertEquals(OrderStatus.CANCELLED, retried.orderStatus());
        assertEquals(paymentStatus, cancelled.paymentStatus());
        assertNull(cancelled.paymentDeadline());
        verify(products).increaseStock(1L, 1);
        verify(coupons).releaseForOrder(order);
        var captor = ArgumentCaptor.forClass(OrderStatusLog.class);
        verify(statusLogs).save(captor.capture());
        OrderStatusLog entry = captor.getValue();
        assertEquals(OrderStatus.PENDING, entry.getFromStatus());
        assertEquals(OrderStatus.CANCELLED, entry.getToStatus());
        assertSame(user, entry.getChangedBy());
        assertEquals(paymentStatus == PaymentStatus.PAID, entry.getCustomerMessage().contains("hoàn tiền"));
        verify(notifications).notifyOrderStatus(order, OrderStatus.CANCELLED, entry.getCustomerMessage());
    }

    @Test
    void khachKhongHuyDuocDonDaXacNhanHoacCuaNguoiKhac() {
        Order order = existingOrder(12L);
        order.setOrderStatus(OrderStatus.CONFIRMED);
        when(currentUser.requireId()).thenReturn(USER_ID);
        when(orders.findForUpdateByIdAndUserId(12L, USER_ID)).thenReturn(Optional.of(order));
        when(orders.findForUpdateByIdAndUserId(13L, USER_ID)).thenReturn(Optional.empty());

        assertEquals(409, assertThrows(ApiException.class, () -> service.cancelMyOrder(12L)).getStatus().value());
        assertEquals(404, assertThrows(ApiException.class, () -> service.cancelMyOrder(13L)).getStatus().value());
        assertEquals(OrderStatus.CONFIRMED, order.getOrderStatus());
        verifyNoInteractions(products, coupons, statusLogs, notifications);
    }

    // ===================== Helper =====================

    /** Sau khi checkout loi: khong log trang thai, khong event mail, khong thong bao, khong xoa gio. */
    private void assertNoSideEffectsAfterFailure() {
        verify(orders, never()).saveAndFlush(any());
        verify(statusLogs, never()).save(any());
        verify(events, never()).publishEvent(any());
        verify(notifications, never()).notifyOrderPlaced(any());
        verify(cartService, never()).clearCart(any());
    }

    /** saveAndFlush la mock -> tu gan id nhu DB de orderCode = VPP-yyyyMMdd-0007. */
    private void stubSaveAssignsId() {
        doAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(ORDER_ID);
            return o;
        }).when(orders).saveAndFlush(any(Order.class));
    }

    private Order captureSavedOrder() {
        ArgumentCaptor<Order> captor = ArgumentCaptor.forClass(Order.class);
        verify(orders).saveAndFlush(captor.capture());
        return captor.getValue();
    }

    private Order existingOrder(Long id) {
        Order o = new Order();
        o.setId(id);
        o.setUser(user);
        o.setOrderCode("VPP-20261202-%04d".formatted(id));
        o.setRecipientName("An");
        o.setPhone("0900000001");
        o.setShippingAddress("1 Võ Văn Ngân");
        o.setTotalAmount(new BigDecimal("15000"));
        OrderItem item = new OrderItem();
        item.setOrder(o);
        item.setProduct(product(1L, "Bút bi", "15000"));
        item.setProductName("Bút bi");
        item.setUnitPrice(new BigDecimal("15000"));
        item.setQuantity(1);
        item.setSubtotal(new BigDecimal("15000"));
        o.getItems().add(item);
        return o;
    }

    private static CheckoutRequest request(String paymentMethod, String couponCode) {
        return new CheckoutRequest("An", "0900000001", "1 Võ Văn Ngân", null, paymentMethod, couponCode);
    }

    private static Product product(Long id, String name, String price) {
        Product p = new Product();
        p.setId(id);
        p.setName(name);
        p.setPrice(new BigDecimal(price));
        return p;
    }

    private static CartItemDto cartItem(Long productId, int qty, String cartPrice) {
        BigDecimal price = new BigDecimal(cartPrice);
        return new CartItemDto(productId, "SP " + productId, null, "Bút viết", price, qty, 100,
                price.multiply(BigDecimal.valueOf(qty)));
    }

    private static CartDto cart(CartItemDto... items) {
        List<CartItemDto> list = Arrays.asList(items);
        BigDecimal total = list.stream().map(CartItemDto::subtotal).reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CartDto(list, list.stream().mapToInt(CartItemDto::quantity).sum(), total);
    }
}
