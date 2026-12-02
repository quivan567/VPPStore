package com.stationery.shop.order;

import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.cart.CartService;
import com.stationery.shop.coupon.CouponService;
import com.stationery.shop.dto.OrderDto;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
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

    @PostMapping("/my/{id}/cancel")
    public OrderDto cancelMyOrder(@PathVariable Long id) {
        return orderService.cancelMyOrder(id);
    }

    /**
     * Xem hoa don PDF cua don cua minh (inline: trinh duyet mo trong tab, van co filename khi luu).
     * 404 neu khong phai don cua minh, 409 neu don da huy, chua duyet hoac chua thanh toan.
     * Khong khai bao produces: Content-Type PDF dat trong ResponseEntity, de loi 404/409 van tra JSON
     * qua ApiExceptionHandler. Swagger mo ta kieu PDF bang @ApiResponse.
     */
    @GetMapping("/my/{id}/invoice")
    @ApiResponse(responseCode = "200", description = "File hóa đơn PDF",
            content = @Content(mediaType = MediaType.APPLICATION_PDF_VALUE,
                    schema = @Schema(type = "string", format = "binary")))
    @ApiResponse(responseCode = "404", description = "Không tìm thấy đơn hàng (hoặc không phải đơn của mình)")
    @ApiResponse(responseCode = "409", description = "Đơn hàng đã hủy, chưa duyệt hoặc chưa thanh toán")
    public ResponseEntity<byte[]> invoice(@PathVariable Long id) {
        return viewPdf(orderService.invoice(id));
    }

    @GetMapping("/my/{id}/confirmation")
    public ResponseEntity<byte[]> confirmation(@PathVariable Long id) {
        return viewPdf(orderService.confirmation(id));
    }

    private ResponseEntity<byte[]> viewPdf(OrderService.Invoice invoice) {
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(invoice.fileName()).build().toString())
                .body(invoice.content());
    }
}
