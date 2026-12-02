package com.stationery.shop.order;

import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.cart.CartService;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.coupon.CouponService;
import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.OrderItem;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.Product;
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
import java.nio.charset.StandardCharsets;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Unit test OrderService.invoice: phan quyen (chi don cua minh), don da huy, ten file.
 * InvoicePdfRenderer tao bang new trong OrderService (khong mock duoc) -> V1 kiem tra ket qua la PDF that;
 * V2/V3 dung order mock de chung minh loi nem ra TRUOC khi doc du lieu de ve PDF.
 */
@ExtendWith(MockitoExtension.class)
class OrderServiceInvoiceTest {

    private static final Long USER_ID = 9L;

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
        VnPayProperties vnPay = new VnPayProperties("", "", null, null, 15, 30);
        service = new OrderService(orders, statusLogs, products, cartService, currentUser, events, vnPay, coupons,
                notifications);
    }

    @Test
    void v1_donCuaMinhThiTraPdfVaTenFileTheoMaDon() {
        // given
        when(currentUser.requireId()).thenReturn(USER_ID);
        when(orders.findByIdAndUserId(7L, USER_ID)).thenReturn(Optional.of(order(OrderStatus.PENDING)));

        // when
        OrderService.Invoice invoice = service.invoice(7L);

        // then: truy van theo user dang dang nhap, file la PDF that, ten file chi dung ma don
        verify(orders).findByIdAndUserId(7L, USER_ID);
        assertEquals("hoa-don-VPP-20261202-0007.pdf", invoice.fileName());
        assertEquals("%PDF", new String(invoice.content(), 0, 4, StandardCharsets.US_ASCII));
    }

    @Test
    void v2_khongTimThayHoacDonNguoiKhacThi404() {
        // given: don 55 cua user khac -> truy van theo (55, 9) rong
        when(currentUser.requireId()).thenReturn(USER_ID);
        when(orders.findByIdAndUserId(55L, USER_ID)).thenReturn(Optional.empty());

        // when
        ApiException ex = assertThrows(ApiException.class, () -> service.invoice(55L));

        // then: 404 (khong phai 403) de khong lo don ton tai
        assertEquals(404, ex.getStatus().value());
        assertEquals("Không tìm thấy đơn hàng", ex.getMessage());
        verify(orders, never()).findById(any());
    }

    @Test
    void v3_donDaHuyThi409VaKhongVePdf() {
        // given: order mock chi tra trang thai CANCELLED
        Order cancelled = mock(Order.class);
        when(cancelled.getOrderStatus()).thenReturn(OrderStatus.CANCELLED);
        when(currentUser.requireId()).thenReturn(USER_ID);
        when(orders.findByIdAndUserId(7L, USER_ID)).thenReturn(Optional.of(cancelled));

        // when
        ApiException ex = assertThrows(ApiException.class, () -> service.invoice(7L));

        // then: dung truoc buoc ve -> khong doc items/ma don (du lieu de ve PDF)
        assertEquals(409, ex.getStatus().value());
        assertEquals("Đơn hàng đã hủy, không thể xuất hóa đơn", ex.getMessage());
        verify(cancelled, never()).getItems();
        verify(cancelled, never()).getOrderCode();
    }

    private static Order order(OrderStatus status) {
        User user = new User();
        user.setId(USER_ID);
        Order o = new Order();
        o.setId(7L);
        o.setUser(user);
        o.setOrderCode("VPP-20261202-0007");
        o.setRecipientName("Nguyễn Văn An");
        o.setPhone("0900000001");
        o.setShippingAddress("1 Võ Văn Ngân");
        o.setTotalAmount(new BigDecimal("15000"));
        o.setOrderStatus(status);
        Product product = new Product();
        product.setId(1L);
        OrderItem item = new OrderItem();
        item.setOrder(o);
        item.setProduct(product);
        item.setProductName("Bút bi Thiên Long");
        item.setUnitPrice(new BigDecimal("15000"));
        item.setQuantity(1);
        item.setSubtotal(new BigDecimal("15000"));
        o.getItems().add(item);
        return o;
    }
}
