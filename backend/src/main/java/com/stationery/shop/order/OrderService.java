package com.stationery.shop.order;

import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.coupon.CouponService;
import com.stationery.shop.cart.CartDtos.CartDto;
import com.stationery.shop.cart.CartDtos.CartItemDto;
import com.stationery.shop.cart.CartService;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.dto.OrderDto;
import com.stationery.shop.payment.VnPayProperties;
import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.OrderItem;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.OrderStatusLog;
import com.stationery.shop.entity.PaymentMethod;
import com.stationery.shop.entity.PaymentStatus;
import com.stationery.shop.entity.Product;
import com.stationery.shop.entity.User;
import com.stationery.shop.notification.NotificationService;
import com.stationery.shop.repository.OrderRepository;
import com.stationery.shop.repository.OrderStatusLogRepository;
import com.stationery.shop.promotion.EffectivePrices;
import com.stationery.shop.repository.ProductRepository;
import jakarta.servlet.http.HttpSession;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

/**
 * Dat hang (checkout) va don hang cua khach dang dang nhap.
 * Map sang OrderDto ngay trong transaction vi open-in-view=false.
 */
@Service
public class OrderService {

    private static final DateTimeFormatter CODE_DATE = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final OrderRepository orders;
    private final OrderStatusLogRepository statusLogs;
    private final ProductRepository products;
    private final CartService cartService;
    private final CurrentUser currentUser;
    private final ApplicationEventPublisher events;
    private final VnPayProperties vnPay;
    private final CouponService coupons;
    private final NotificationService notifications;
    /** Lop thuong (khong phai bean): khong doi constructor de test cua nhom khong bi anh huong. */
    private final InvoicePdfRenderer invoiceRenderer = new InvoicePdfRenderer();

    public OrderService(OrderRepository orders, OrderStatusLogRepository statusLogs, ProductRepository products,
                        CartService cartService, CurrentUser currentUser, ApplicationEventPublisher events,
                        VnPayProperties vnPay, CouponService coupons, NotificationService notifications) {
        this.vnPay = vnPay;
        this.coupons = coupons;
        this.orders = orders;
        this.statusLogs = statusLogs;
        this.products = products;
        this.cartService = cartService;
        this.currentUser = currentUser;
        this.events = events;
        this.notifications = notifications;
    }

    /**
     * Tao don (COD hoac VNPAY) tu gio hang (luu DB) cua user hien tai.
     * Don VNPAY: tao o trang thai PENDING + UNPAID, FE goi tiep POST /api/payments/vnpay/create de lay link.
     * CartService co @Transactional (REQUIRED) nen getCart/clearCart tham gia chung transaction nay:
     * loi o bat ky buoc nao -> rollback ca tru kho, luu don va xoa gio.
     * KHONG try/catch nuot ApiException tu CartService (transaction da bi danh dau rollback-only).
     *
     * READ_COMMITTED (khong dung REPEATABLE READ mac dinh): MariaDB 11.6+ bat innodb_snapshot_isolation=ON,
     * o REPEATABLE READ neu 2 nguoi cung mua mon cuoi thi UPDATE tru kho cua nguoi den sau nem loi 1020
     * "Record has changed since last read" (-> 500) thay vi doc lai dong moi nhat. O READ_COMMITTED,
     * UPDATE cho transaction kia commit roi xet lai dieu kien tren du lieu moi -> 0 dong -> tra 400 "het hang".
     */
    @Transactional(isolation = Isolation.READ_COMMITTED)
    public OrderDto checkout(CheckoutRequest req, HttpSession session) {
        User user = currentUser.requireEntity();
        PaymentMethod method = req.resolvedPaymentMethod();
        if (method == PaymentMethod.VNPAY && !vnPay.enabled()) {
            throw ApiException.field(HttpStatus.BAD_REQUEST, "paymentMethod",
                    "Thanh toán VNPay hiện chưa khả dụng, vui lòng chọn COD");
        }

        CartDto cart = cartService.getCart(session);
        if (cart.items().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Giỏ hàng đang trống");
        }

        Order order = new Order();
        order.setUser(user);
        order.setRecipientName(req.recipientName().trim());
        order.setPhone(req.phone().trim());
        order.setShippingAddress(req.shippingAddress().trim());
        order.setNote(req.note() == null || req.note().isBlank() ? null : req.note().trim());

        // Sap xep theo productId: moi transaction khoa cac dong products theo cung thu tu -> tranh deadlock
        List<CartItemDto> cartItems = cart.items().stream()
                .sorted(Comparator.comparing(CartItemDto::productId))
                .toList();

        var prices = EffectivePrices.load(products, cartItems.stream().map(CartItemDto::productId).toList());
        BigDecimal total = BigDecimal.ZERO;
        for (CartItemDto ci : cartItems) {
            int qty = ci.quantity();
            Product product = products.findActiveById(ci.productId())
                    .orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST,
                            "Sản phẩm \"" + ci.name() + "\" đã ngừng bán, vui lòng xóa khỏi giỏ hàng"));

            // Kiem tra + tru kho nguyen tu; 0 dong = khong du hang (hoac vua bi an)
            if (products.decreaseStock(product.getId(), qty) == 0) {
                throw outOfStock(product);
            }

            // Gia va ten lay tu DB tai thoi diem mua, khong tin gia trong gio
            BigDecimal unitPrice = prices.getOrDefault(product.getId(), product.getPrice());
            BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(qty));

            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setProduct(product);
            item.setProductName(product.getName());
            item.setUnitPrice(unitPrice);
            item.setQuantity(qty);
            item.setSubtotal(subtotal);
            order.getItems().add(item);
            total = total.add(subtotal);
        }
        BigDecimal itemsTotal = total;
        BigDecimal discount = BigDecimal.ZERO;
        String couponCode = null;
        // Chi preview o day (chua ghi usage). consume sau khi order co id.
        if (req.couponCode() != null && !req.couponCode().isBlank()) {
            CouponService.Quote quote = coupons.preview(req.couponCode(), itemsTotal, user.getId());
            discount = quote.discount();
            couponCode = quote.code();
            total = quote.payable();
        }
        if (req.expectedTotal() != null && total.compareTo(req.expectedTotal()) != 0) {
            throw ApiException.field(HttpStatus.CONFLICT, "expectedTotal",
                    "Tổng thanh toán đã thay đổi. Vui lòng kiểm tra lại trước khi đặt hàng.");
        }
        if (method == PaymentMethod.VNPAY && total.compareTo(BigDecimal.valueOf(1000)) < 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Số tiền sau giảm giá chưa đủ để thanh toán VNPay");
        }
        order.setDiscountAmount(discount);
        order.setCouponCode(couponCode);
        order.setTotalAmount(total);
        order.setPaymentMethod(method.name());
        if (method == PaymentMethod.VNPAY) {
            order.setPaymentDeadline(vnPay.newPaymentDeadline(order));
        }
        // UNPAID, PENDING, orderDate: gia tri mac dinh trong entity Order

        // Ma tam (duy nhat) de INSERT, sau do doi thanh VPP-yyyyMMdd-NNNN theo id (id duy nhat -> ma khong trung)
        order.setOrderCode("TMP-" + UUID.randomUUID().toString().replace("-", "").substring(0, 20));
        orders.saveAndFlush(order);
        order.setOrderCode("VPP-%s-%04d".formatted(order.getOrderDate().format(CODE_DATE), order.getId()));

        if (couponCode != null) {
            coupons.consume(couponCode, itemsTotal, user, order);
        }

        OrderStatusLog placed = new OrderStatusLog();
        placed.setOrder(order);
        placed.setFromStatus(null);
        placed.setToStatus(OrderStatus.PENDING);
        placed.setNote("Khách đặt hàng thành công");
        placed.setChangedBy(user);
        statusLogs.save(placed);

        // MailListener chi gui sau khi commit (AFTER_COMMIT + @Async)
        events.publishEvent(new OrderPlacedEvent(order.getId(), order.getOrderCode(), user.getEmail(),
                order.getRecipientName(), order.getTotalAmount(), order.getPaymentMethod()));
        notifications.notifyOrderPlaced(order);

        cartService.clearCart(session);

        return customerOrder(order);
    }

    /** Tat ca don cua minh, moi nhat truoc (FE tu loc theo trang thai). */
    @Transactional(readOnly = true)
    public List<OrderDto> myOrders() {
        return orders.findByUserIdOrderByOrderDateDescIdDesc(currentUser.requireId()).stream()
                .map(this::customerOrder)
                .toList();
    }

    /** Chi tiet 1 don cua minh. Don khong ton tai va don cua nguoi khac deu tra 404 (khong lo su ton tai). */
    @Transactional(readOnly = true)
    public OrderDto myOrder(Long id) {
        return customerOrder(ownOrder(id));
    }

    @Transactional
    public OrderDto cancelMyOrder(Long id) {
        Order order = orders.findForUpdateByIdAndUserId(id, currentUser.requireId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
        if (order.getOrderStatus() == OrderStatus.CANCELLED) {
            return customerOrder(order);
        }
        if (order.getOrderStatus() != OrderStatus.PENDING) {
            throw new ApiException(HttpStatus.CONFLICT, "Bạn chỉ có thể hủy đơn khi cửa hàng chưa xác nhận");
        }

        order.getItems().stream()
                .sorted(Comparator.comparing(item -> item.getProduct().getId()))
                .forEach(item -> products.increaseStock(item.getProduct().getId(), item.getQuantity()));
        order.setOrderStatus(OrderStatus.CANCELLED);
        coupons.releaseForOrder(order);

        boolean paidOnline = PaymentMethod.VNPAY.name().equals(order.getPaymentMethod())
                && order.getPaymentStatus() == PaymentStatus.PAID;
        String message = paidOnline
                ? "Bạn đã hủy đơn " + order.getOrderCode() + ". Vui lòng liên hệ cửa hàng để được hỗ trợ hoàn tiền VNPay."
                : "Bạn đã hủy đơn " + order.getOrderCode() + " thành công.";
        OrderStatusLog entry = new OrderStatusLog();
        entry.setOrder(order);
        entry.setFromStatus(OrderStatus.PENDING);
        entry.setToStatus(OrderStatus.CANCELLED);
        entry.setChangedBy(order.getUser());
        entry.setNote("Khách hàng tự hủy đơn trước khi cửa hàng xác nhận");
        entry.setCustomerMessage(message);
        statusLogs.save(entry);
        notifications.notifyOrderStatus(order, OrderStatus.CANCELLED, message);
        return customerOrder(order);
    }

    /** File hoa don: ten file (chi dung ma don, ASCII) + noi dung PDF. */
    public record Invoice(String fileName, byte[] content) {
    }

    /**
     * Hoa don PDF cua don da thanh toan va da duoc admin duyet.
     * Ve PDF NGAY TRONG transaction: open-in-view=false, doc items/user ngoai transaction se loi lazy loading.
     */
    @Transactional(readOnly = true)
    public Invoice invoice(Long id) {
        Order order = ownOrder(id);
        if (order.getOrderStatus() == OrderStatus.CANCELLED) {
            throw new ApiException(HttpStatus.CONFLICT, "Đơn hàng đã hủy, không thể xuất hóa đơn");
        }
        if (order.getPaymentStatus() != PaymentStatus.PAID) {
            throw new ApiException(HttpStatus.CONFLICT, "Đơn hàng chưa thanh toán, chưa thể xuất hóa đơn");
        }
        requireApproved(order);
        byte[] pdf = invoiceRenderer.render(customerOrder(order));
        return new Invoice("hoa-don-" + order.getOrderCode() + ".pdf", pdf);
    }

    @Transactional(readOnly = true)
    public Invoice confirmation(Long id) {
        Order order = ownOrder(id);
        if (!PaymentMethod.COD.name().equals(order.getPaymentMethod())) {
            throw new ApiException(HttpStatus.CONFLICT, "Phiếu xác nhận chỉ áp dụng cho đơn COD");
        }
        requireApproved(order);
        byte[] pdf = invoiceRenderer.renderConfirmation(customerOrder(order));
        return new Invoice("xac-nhan-don-hang-" + order.getOrderCode() + ".pdf", pdf);
    }

    private Order ownOrder(Long id) {
        return orders.findByIdAndUserId(id, currentUser.requireId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
    }

    private static void requireApproved(Order order) {
        if (order.getOrderStatus() == OrderStatus.CANCELLED) {
            throw new ApiException(HttpStatus.CONFLICT, "Đơn hàng đã hủy, không thể xuất phiếu xác nhận");
        }
        if (order.getOrderStatus() != OrderStatus.CONFIRMED && order.getOrderStatus() != OrderStatus.SHIPPING
                && order.getOrderStatus() != OrderStatus.COMPLETED) {
            throw new ApiException(HttpStatus.CONFLICT, "Đơn hàng đang chờ duyệt, chưa thể xuất chứng từ");
        }
    }

    private OrderDto customerOrder(Order order) {
        return OrderDto.forCustomer(order, VnPayProperties.awaitingPayment(order) ? vnPay.paymentDeadline(order) : null);
    }

    /** Doc lai ton kho thuc te tu DB (entity trong persistence context co the da cu) de bao loi ro rang. */
    private ApiException outOfStock(Product product) {
        int stock = products.findQuantityById(product.getId()).orElse(0);
        String message = stock <= 0
                ? "Sản phẩm \"" + product.getName() + "\" đã hết hàng"
                : "Sản phẩm \"" + product.getName() + "\" chỉ còn " + stock + " sản phẩm";
        return new ApiException(HttpStatus.BAD_REQUEST, message);
    }
}
