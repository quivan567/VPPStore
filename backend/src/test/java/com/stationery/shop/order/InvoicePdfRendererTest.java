package com.stationery.shop.order;

import com.stationery.shop.dto.OrderDto;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.PaymentStatus;
import org.junit.jupiter.api.Test;
import org.openpdf.text.pdf.PdfReader;
import org.openpdf.text.pdf.parser.PdfTextExtractor;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Unit test InvoicePdfRenderer: khong Spring, khong DB. Tao PDF that roi trich text bang PdfTextExtractor.
 */
class InvoicePdfRendererTest {

    private final InvoicePdfRenderer renderer = new InvoicePdfRenderer();

    @Test
    void r1_donHaiMonKhongCouponTaoPdfCoMaDonVaTenSanPham() throws IOException {
        // given
        OrderDto order = order(null, BigDecimal.ZERO, new BigDecimal("35000"));

        // when
        byte[] pdf = renderer.render(order);

        // then
        assertEquals("%PDF", new String(pdf, 0, 4, StandardCharsets.US_ASCII));
        String text = textOf(pdf);
        assertTrue(text.contains("VPP-20261202-0007"), text);
        assertTrue(text.contains("Vở kẻ ngang Hồng Hà"), text);
        assertTrue(text.contains("Tổng cộng"), text);
        assertTrue(text.contains("35.000đ"), text);
    }

    @Test
    void r2_tiengVietCoDauHienDungNhoFontNhung() throws IOException {
        // given
        OrderDto order = order(null, BigDecimal.ZERO, new BigDecimal("35000"));

        // when
        String text = textOf(renderer.render(order));

        // then: Helvetica mac dinh se mat dau; trich duoc dung chu chung to font Noto Sans da nhung
        assertTrue(text.contains("Nguyễn Văn An"), text);
        assertTrue(text.contains("Bút bi Thiên Long"), text);
        assertTrue(text.contains("Địa chỉ giao: 1 Võ Văn Ngân, Thủ Đức"), text);
    }

    @Test
    void r3_coCouponThiCoDongGiamGiaKemMaVaSoTien() throws IOException {
        // given: tam tinh 35.000d, giam 5.000d, tong cong luu trong don 30.000d
        OrderDto order = order("GIAM5K", new BigDecimal("5000"), new BigDecimal("30000"));

        // when
        String text = textOf(renderer.render(order));

        // then
        assertTrue(text.contains("Giảm giá"), text);
        assertTrue(text.contains("- 5.000đ (mã GIAM5K)"), text);
        assertTrue(text.contains("30.000đ"), text);
    }

    @Test
    void r4_khongCouponThiKhongCoDongGiamGia() throws IOException {
        // given
        OrderDto order = order(null, BigDecimal.ZERO, new BigDecimal("35000"));

        // when
        String text = textOf(renderer.render(order));

        // then
        assertFalse(text.contains("Giảm giá"), text);
    }

    @Test
    void r5_dinhDangTienCoDauChamNganNghin() {
        // given / when / then
        assertEquals("15.000đ", InvoicePdfRenderer.formatMoney(new BigDecimal("15000")));
        assertEquals("1.250.000đ", InvoicePdfRenderer.formatMoney(new BigDecimal("1250000")));
        assertEquals("0đ", InvoicePdfRenderer.formatMoney(null));
    }

    @Test
    void r6_tongCongInDungSoDaLuuKhongTinhLai() throws IOException {
        // given: du lieu khong khop (tam tinh 35.000d nhung don luu 33.000d) -> van in 33.000d
        OrderDto order = order(null, BigDecimal.ZERO, new BigDecimal("33000"));

        // when
        String text = textOf(renderer.render(order));

        // then
        assertTrue(text.contains("35.000đ"), text);
        assertTrue(text.contains("33.000đ"), text);
    }

    @Test
    void r7_daThanhToanThiTieuDeLaHoaDonBanHang() throws IOException {
        // given
        OrderDto order = order(null, BigDecimal.ZERO, new BigDecimal("35000"), PaymentStatus.PAID);

        // when
        String text = textOf(renderer.render(order));

        // then
        assertTrue(text.contains("HÓA ĐƠN BÁN HÀNG"), text);
        assertFalse(text.contains("PHIẾU ĐẶT HÀNG"), text);
        assertTrue(text.contains("Đã thanh toán"), text);
    }

    @Test
    void r8_chuaThanhToanThiTieuDeLaPhieuDatHang() throws IOException {
        // given
        OrderDto order = order(null, BigDecimal.ZERO, new BigDecimal("35000"), PaymentStatus.UNPAID);

        // when
        String text = textOf(renderer.render(order));

        // then
        assertTrue(text.contains("PHIẾU ĐẶT HÀNG"), text);
        assertFalse(text.contains("HÓA ĐƠN BÁN HÀNG"), text);
        assertTrue(text.contains("Chưa thanh toán"), text);
    }

    // ===================== Helper =====================

    private static String textOf(byte[] pdf) throws IOException {
        return new PdfTextExtractor(new PdfReader(pdf)).getTextFromPage(1);
    }

    /** Don chua thanh toan (UNPAID). */
    private static OrderDto order(String couponCode, BigDecimal discount, BigDecimal totalAmount) {
        return order(couponCode, discount, totalAmount, PaymentStatus.UNPAID);
    }

    /** Don 2 mon: 3 x 5.000d + 1 x 20.000d = tam tinh 35.000d. */
    private static OrderDto order(String couponCode, BigDecimal discount, BigDecimal totalAmount,
                                  PaymentStatus paymentStatus) {
        List<OrderDto.Item> items = List.of(
                new OrderDto.Item(1L, 1L, "Bút bi Thiên Long TL-027 xanh", null,
                        new BigDecimal("5000"), 3, new BigDecimal("15000")),
                new OrderDto.Item(2L, 2L, "Vở kẻ ngang Hồng Hà 200 trang", null,
                        new BigDecimal("20000"), 1, new BigDecimal("20000")));
        return new OrderDto(7L, "VPP-20261202-0007", 9L, "Nguyễn Văn An", "0900000001",
                "1 Võ Văn Ngân, Thủ Đức", null, LocalDateTime.of(2026, 12, 2, 14, 5), totalAmount,
                "COD", paymentStatus, OrderStatus.PENDING, 4, items, null, null, List.of(),
                couponCode, discount, null);
    }
}
