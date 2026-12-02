package com.stationery.shop.order;

import com.stationery.shop.dto.OrderDto;
import com.stationery.shop.entity.PaymentStatus;
import org.openpdf.text.Document;
import org.openpdf.text.DocumentException;
import org.openpdf.text.Element;
import org.openpdf.text.Font;
import org.openpdf.text.PageSize;
import org.openpdf.text.Paragraph;
import org.openpdf.text.Phrase;
import org.openpdf.text.Rectangle;
import org.openpdf.text.pdf.BaseFont;
import org.openpdf.text.pdf.PdfPCell;
import org.openpdf.text.pdf.PdfPTable;
import org.openpdf.text.pdf.PdfWriter;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.format.DateTimeFormatter;

/**
 * Ve hoa don PDF tu OrderDto bang OpenPDF. Khong goi DB, khong phu thuoc Spring -> unit test truc tiep.
 * Font Noto Sans (OFL 1.1) nhung trong PDF voi IDENTITY_H de hien dung dau tieng Viet
 * (font mac dinh Helvetica khong co glyph tieng Viet). Nguon font: docs/nguon-font.md.
 */
public class InvoicePdfRenderer {

    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final Color MUTED = new Color(100, 116, 139);
    private static final Color HEADER_BG = new Color(226, 232, 240);

    /**
     * Nap font 1 lan, chi khi ve hoa don dau tien (lazy holder): new InvoicePdfRenderer() khong doc file,
     * nen OrderService va cac test khong lien quan khong bi anh huong neu font co van de.
     */
    private static final class Fonts {
        static final BaseFont REGULAR = loadFont("NotoSans-Regular.ttf");
        static final BaseFont BOLD = loadFont("NotoSans-Bold.ttf");
    }

    /** Tao file PDF cho 1 don. Tong cong in dung totalAmount da luu, khong tinh lai. */
    public byte[] render(OrderDto order) {
        return render(order, documentTitle(order));
    }

    public byte[] renderConfirmation(OrderDto order) {
        return render(order, "PHIẾU XÁC NHẬN ĐƠN HÀNG");
    }

    private byte[] render(OrderDto order, String documentTitle) {
        Font title = new Font(Fonts.BOLD, 18);
        Font heading = new Font(Fonts.BOLD, 14);
        Font normal = new Font(Fonts.REGULAR, 10);
        Font bold = new Font(Fonts.BOLD, 10);
        Font small = new Font(Fonts.REGULAR, 8, Font.NORMAL, MUTED);
        Font total = new Font(Fonts.BOLD, 12);

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 40, 40, 40, 40);
        try {
            PdfWriter.getInstance(document, out);
            document.addTitle(documentTitle + " " + order.orderCode());
            document.open();

            // 1. Tieu de chung tu.
            document.add(new Paragraph("VPP Store", title));
            Paragraph invoiceTitle = new Paragraph(documentTitle, heading);
            invoiceTitle.setAlignment(Element.ALIGN_CENTER);
            invoiceTitle.setSpacingBefore(6);
            document.add(invoiceTitle);
            Paragraph disclaimer = new Paragraph("Chứng từ bán hàng nội bộ, không thay thế hóa đơn điện tử.", small);
            disclaimer.setAlignment(Element.ALIGN_CENTER);
            disclaimer.setSpacingAfter(12);
            document.add(disclaimer);

            // 2. Ma don, ngay dat
            document.add(labelLine("Mã đơn: ", order.orderCode(), bold, normal));
            document.add(labelLine("Ngày đặt: ",
                    order.orderDate() == null ? "" : order.orderDate().format(DATE_TIME), bold, normal));

            // 3. Nguoi nhan
            Paragraph recipient = labelLine("Người nhận: ", order.recipientName(), bold, normal);
            recipient.setSpacingBefore(8);
            document.add(recipient);
            document.add(labelLine("Số điện thoại: ", order.phone(), bold, normal));
            document.add(labelLine("Địa chỉ giao: ", order.shippingAddress(), bold, normal));
            if (order.note() != null && !order.note().isBlank()) {
                document.add(labelLine("Ghi chú: ", order.note(), bold, normal));
            }

            // 4. Bang hang
            document.add(itemsTable(order, normal, bold));

            // 5. Tong ket
            BigDecimal itemsTotal = order.items().stream()
                    .map(OrderDto.Item::subtotal)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            PdfPTable summary = new PdfPTable(new float[]{1.2f, 2f});
            summary.setWidthPercentage(60);
            summary.setHorizontalAlignment(Element.ALIGN_RIGHT);
            summary.setSpacingBefore(8);
            summaryRow(summary, "Tạm tính", formatMoney(itemsTotal), normal);
            BigDecimal discount = order.discountAmount();
            if (discount != null && discount.signum() > 0) {
                String code = order.couponCode() == null || order.couponCode().isBlank()
                        ? "" : " (mã " + order.couponCode() + ")";
                summaryRow(summary, "Giảm giá", "- " + formatMoney(discount) + code, normal);
            }
            summaryRow(summary, "Tổng cộng", formatMoney(order.totalAmount()), total);
            document.add(summary);

            // 6. Thanh toan
            Paragraph payment = labelLine("Phương thức thanh toán: ", paymentMethodLabel(order.paymentMethod()),
                    bold, normal);
            payment.setSpacingBefore(12);
            document.add(payment);
            document.add(labelLine("Trạng thái thanh toán: ",
                    order.paymentStatus() == PaymentStatus.PAID ? "Đã thanh toán" : "Chưa thanh toán", bold, normal));

            document.close();
        } catch (DocumentException e) {
            throw new IllegalStateException("Không tạo được hóa đơn PDF", e);
        }
        return out.toByteArray();
    }

    /** 15000 -> "15.000đ" (dau cham ngan nghin, khong phu thuoc locale cua may chay). */
    public static String formatMoney(BigDecimal amount) {
        DecimalFormatSymbols symbols = new DecimalFormatSymbols();
        symbols.setGroupingSeparator('.');
        symbols.setDecimalSeparator(',');
        DecimalFormat format = new DecimalFormat("#,##0", symbols);
        return format.format(amount == null ? BigDecimal.ZERO : amount) + "đ";
    }

    private static PdfPTable itemsTable(OrderDto order, Font normal, Font bold) {
        PdfPTable table = new PdfPTable(new float[]{0.6f, 4.4f, 0.8f, 1.6f, 1.8f});
        table.setWidthPercentage(100);
        table.setSpacingBefore(12);
        table.setHeaderRows(1);
        String[] headers = {"STT", "Sản phẩm", "SL", "Đơn giá", "Thành tiền"};
        int[] align = {Element.ALIGN_CENTER, Element.ALIGN_LEFT, Element.ALIGN_CENTER,
                Element.ALIGN_RIGHT, Element.ALIGN_RIGHT};
        for (int i = 0; i < headers.length; i++) {
            PdfPCell cell = cell(headers[i], bold, align[i]);
            cell.setBackgroundColor(HEADER_BG);
            table.addCell(cell);
        }
        int index = 1;
        for (OrderDto.Item item : order.items()) {
            table.addCell(cell(String.valueOf(index++), normal, Element.ALIGN_CENTER));
            table.addCell(cell(item.productName(), normal, Element.ALIGN_LEFT));
            table.addCell(cell(String.valueOf(item.quantity()), normal, Element.ALIGN_CENTER));
            table.addCell(cell(formatMoney(item.unitPrice()), normal, Element.ALIGN_RIGHT));
            table.addCell(cell(formatMoney(item.subtotal()), normal, Element.ALIGN_RIGHT));
        }
        return table;
    }

    private static PdfPCell cell(String text, Font font, int horizontalAlign) {
        PdfPCell cell = new PdfPCell(new Phrase(text == null ? "" : text, font));
        cell.setHorizontalAlignment(horizontalAlign);
        cell.setVerticalAlignment(Element.ALIGN_MIDDLE);
        cell.setPadding(5);
        return cell;
    }

    private static void summaryRow(PdfPTable table, String label, String value, Font font) {
        PdfPCell left = cell(label, font, Element.ALIGN_LEFT);
        PdfPCell right = cell(value, font, Element.ALIGN_RIGHT);
        left.setBorder(Rectangle.NO_BORDER);
        right.setBorder(Rectangle.NO_BORDER);
        table.addCell(left);
        table.addCell(right);
    }

    private static Paragraph labelLine(String label, String value, Font labelFont, Font valueFont) {
        Paragraph p = new Paragraph();
        p.add(new Phrase(label, labelFont));
        p.add(new Phrase(value == null ? "" : value, valueFont));
        return p;
    }

    /** Chi don da thanh toan (PAID) moi goi la hoa don ban hang; con lai la phieu dat hang. */
    static String documentTitle(OrderDto order) {
        return order.paymentStatus() == PaymentStatus.PAID ? "HÓA ĐƠN BÁN HÀNG" : "PHIẾU ĐẶT HÀNG";
    }

    private static String paymentMethodLabel(String method) {
        if ("VNPAY".equalsIgnoreCase(method)) {
            return "VNPay";
        }
        return "Thanh toán khi nhận hàng (COD)";
    }

    private static BaseFont loadFont(String fileName) {
        try (InputStream in = InvoicePdfRenderer.class.getResourceAsStream("/fonts/" + fileName)) {
            if (in == null) {
                throw new IllegalStateException("Thiếu file font /fonts/" + fileName);
            }
            byte[] bytes = in.readAllBytes();
            return BaseFont.createFont(fileName, BaseFont.IDENTITY_H, BaseFont.EMBEDDED, true, bytes, null);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        } catch (DocumentException e) {
            throw new IllegalStateException("Không nạp được font " + fileName, e);
        }
    }
}
