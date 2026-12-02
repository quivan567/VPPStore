package com.stationery.shop.admin.order;

import com.stationery.shop.admin.order.AdminOrderDtos.ItemQuantityRequest;
import com.stationery.shop.admin.order.AdminOrderDtos.OrderStatsResponse;
import com.stationery.shop.admin.order.AdminOrderDtos.StatusUpdateRequest;
import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.catalog.CatalogDtos.PageResponse;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.dto.OrderDto;
import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.OrderItem;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.OrderStatusLog;
import com.stationery.shop.entity.PaymentMethod;
import com.stationery.shop.entity.PaymentStatus;
import com.stationery.shop.entity.User;
import com.stationery.shop.coupon.CouponService;
import com.stationery.shop.notification.NotificationService;
import com.stationery.shop.repository.OrderRepository;
import com.stationery.shop.repository.OrderStatusLogRepository;
import com.stationery.shop.repository.ProductRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Quan ly don hang phia admin: danh sach, chi tiet, cap nhat trang thai, sua so luong item.
 * Luong trang thai: PENDING→CONFIRMED|CANCELLED, CONFIRMED→SHIPPING|CANCELLED,
 * SHIPPING→COMPLETED|CANCELLED. Huy = hoan kho; COMPLETED = COD thanh PAID.
 */
@Service
public class AdminOrderService {

    private static final Map<OrderStatus, Set<OrderStatus>> TRANSITIONS = Map.of(
            OrderStatus.PENDING, Set.of(OrderStatus.CONFIRMED, OrderStatus.CANCELLED),
            OrderStatus.CONFIRMED, Set.of(OrderStatus.SHIPPING, OrderStatus.CANCELLED),
            OrderStatus.SHIPPING, Set.of(OrderStatus.COMPLETED, OrderStatus.CANCELLED),
            OrderStatus.COMPLETED, Set.of(),
            OrderStatus.CANCELLED, Set.of()
    );

    private final OrderRepository orders;
    private final OrderStatusLogRepository statusLogs;
    private final ProductRepository products;
    private final CurrentUser currentUser;
    private final NotificationService notifications;
    private final CouponService coupons;

    public AdminOrderService(OrderRepository orders, OrderStatusLogRepository statusLogs,
                             ProductRepository products, CurrentUser currentUser,
                             NotificationService notifications, CouponService coupons) {
        this.orders = orders;
        this.statusLogs = statusLogs;
        this.products = products;
        this.currentUser = currentUser;
        this.notifications = notifications;
        this.coupons = coupons;
    }

    @Transactional(readOnly = true)
    public PageResponse<OrderDto> list(String q, OrderStatus status, PaymentStatus paymentStatus,
                                       boolean awaitingApproval, LocalDate fromDate, LocalDate toDate,
                                       String sort, int page, int size) {
        String query = q == null ? "" : q.trim();
        LocalDateTime from = fromDate == null ? null : fromDate.atStartOfDay();
        LocalDateTime to = toDate == null ? null : toDate.atTime(LocalTime.MAX);
        Sort orderSort = resolveSort(sort);
        var result = orders.searchAdmin(query, status, paymentStatus, awaitingApproval, from, to,
                PageRequest.of(Math.max(page, 0), clampSize(size), orderSort));
        return PageResponse.of(result, o -> OrderDto.summary(o, true));
    }

    @Transactional(readOnly = true)
    public OrderDto get(Long id) {
        Order order = orders.findDetailById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
        return OrderDto.from(order, true, statusLogs.findByOrderIdOrderByCreatedAtAscIdAsc(id));
    }

    @Transactional(readOnly = true)
    public OrderStatsResponse stats() {
        Map<OrderStatus, Long> byStatus = new EnumMap<>(OrderStatus.class);
        for (Object[] row : orders.countGroupedByStatus()) {
            byStatus.put((OrderStatus) row[0], (Long) row[1]);
        }
        long total = byStatus.values().stream().mapToLong(Long::longValue).sum();
        long pending = byStatus.getOrDefault(OrderStatus.PENDING, 0L);
        long processing = byStatus.getOrDefault(OrderStatus.CONFIRMED, 0L)
                + byStatus.getOrDefault(OrderStatus.SHIPPING, 0L);
        long completed = byStatus.getOrDefault(OrderStatus.COMPLETED, 0L);
        long cancelled = byStatus.getOrDefault(OrderStatus.CANCELLED, 0L);

        // So sanh 7 ngay gan day voi 7 ngay truoc do
        LocalDateTime curFrom = LocalDate.now().minusDays(6).atStartOfDay();
        LocalDateTime prevFrom = LocalDate.now().minusDays(13).atStartOfDay();

        long curTotal = orders.countByOrderDateGreaterThanEqual(curFrom);
        long prevTotal = Math.max(0, orders.countByOrderDateGreaterThanEqual(prevFrom) - curTotal);
        long curPending = orders.countByOrderStatusAndOrderDateGreaterThanEqual(OrderStatus.PENDING, curFrom);
        long prevPending = Math.max(0,
                orders.countByOrderStatusAndOrderDateGreaterThanEqual(OrderStatus.PENDING, prevFrom) - curPending);
        long curProcessing = orders.countByOrderStatusAndOrderDateGreaterThanEqual(OrderStatus.CONFIRMED, curFrom)
                + orders.countByOrderStatusAndOrderDateGreaterThanEqual(OrderStatus.SHIPPING, curFrom);
        long prevProcessing = Math.max(0,
                orders.countByOrderStatusAndOrderDateGreaterThanEqual(OrderStatus.CONFIRMED, prevFrom)
                        + orders.countByOrderStatusAndOrderDateGreaterThanEqual(OrderStatus.SHIPPING, prevFrom)
                        - curProcessing);
        long curCompleted = orders.countByOrderStatusAndOrderDateGreaterThanEqual(OrderStatus.COMPLETED, curFrom);
        long prevCompleted = Math.max(0,
                orders.countByOrderStatusAndOrderDateGreaterThanEqual(OrderStatus.COMPLETED, prevFrom) - curCompleted);

        return new OrderStatsResponse(
                total, pending, orders.countAwaitingApproval(), processing, completed, cancelled,
                pctChange(curTotal, prevTotal),
                pctChange(curPending, prevPending),
                pctChange(curProcessing, prevProcessing),
                pctChange(curCompleted, prevCompleted)
        );
    }

    @Transactional
    public OrderDto updateStatus(Long id, StatusUpdateRequest req) {
        // Khoa dong don: khong chay chong voi VnPayService.process / PaymentExpiryJob (mat cap nhat, hoan kho 2 lan)
        orders.findForUpdateById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
        Order order = orders.findDetailById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));

        OrderStatus current = order.getOrderStatus();
        OrderStatus next = req.orderStatus();
        Set<OrderStatus> allowed = TRANSITIONS.getOrDefault(current, Set.of());
        if (!allowed.contains(next)) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Không thể chuyển từ \"" + label(current) + "\" sang \"" + label(next) + "\"");
        }
        boolean cod = PaymentMethod.COD.name().equals(order.getPaymentMethod());
        // Don online chua thanh toan: chi duoc huy (hoac cho khach thanh toan / job tu huy)
        if (!cod && order.getPaymentStatus() != PaymentStatus.PAID && next != OrderStatus.CANCELLED) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Đơn thanh toán online chưa được thanh toán, chưa thể chuyển sang \"" + label(next) + "\"");
        }

        if (next == OrderStatus.CANCELLED) {
            restoreStock(order);
            coupons.releaseForOrder(order);
        }
        // Chi don COD moi thu tien khi giao xong; don VNPay chi VnPayService.process duoc set PAID
        if (next == OrderStatus.COMPLETED && cod) {
            order.setPaymentStatus(PaymentStatus.PAID);
        }

        order.setOrderStatus(next);
        writeLog(order, current, next, req.note(), req.customerMessage());
        orders.save(order);
        notifications.notifyOrderStatus(order, next, req.customerMessage());
        return OrderDto.from(order, true, statusLogs.findByOrderIdOrderByCreatedAtAscIdAsc(id));
    }

    @Transactional
    public OrderDto updateItemQuantity(Long orderId, Long itemId, ItemQuantityRequest req) {
        orders.findForUpdateById(orderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
        Order order = orders.findDetailById(orderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));

        if (order.getOrderStatus() != OrderStatus.PENDING && order.getOrderStatus() != OrderStatus.CONFIRMED) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Chỉ được sửa số lượng khi đơn đang chờ xác nhận hoặc đã xác nhận");
        }
        // Don online: so tien da gui sang VNPay (hoac da thu) - doi so luong se lech so tien
        if (order.getPaymentStatus() == PaymentStatus.PAID || !"COD".equals(order.getPaymentMethod())) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Không thể sửa số lượng đơn thanh toán online");
        }

        OrderItem item = order.getItems().stream()
                .filter(i -> i.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm trong đơn"));

        int newQty = req.quantity();
        int oldQty = item.getQuantity();
        int delta = newQty - oldQty;
        if (delta > 0) {
            if (products.decreaseStock(item.getProduct().getId(), delta) == 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST,
                        "Không đủ tồn kho cho sản phẩm \"" + item.getProductName() + "\"");
            }
        } else if (delta < 0) {
            products.increaseStock(item.getProduct().getId(), -delta);
        }

        item.setQuantity(newQty);
        item.setSubtotal(item.getUnitPrice().multiply(BigDecimal.valueOf(newQty)));
        BigDecimal total = order.getItems().stream()
                .map(OrderItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        order.setTotalAmount(total);
        orders.save(order);
        return OrderDto.from(order, true, statusLogs.findByOrderIdOrderByCreatedAtAscIdAsc(orderId));
    }

    private void restoreStock(Order order) {
        for (OrderItem item : order.getItems()) {
            products.increaseStock(item.getProduct().getId(), item.getQuantity());
        }
    }

    private void writeLog(Order order, OrderStatus from, OrderStatus to, String note, String customerMessage) {
        User admin = currentUser.requireEntity();
        OrderStatusLog log = new OrderStatusLog();
        log.setOrder(order);
        log.setFromStatus(from);
        log.setToStatus(to);
        log.setNote(blankToNull(note));
        log.setCustomerMessage(blankToNull(customerMessage));
        log.setChangedBy(admin);
        statusLogs.save(log);
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static String label(OrderStatus s) {
        return switch (s) {
            case PENDING -> "Chờ duyệt";
            case CONFIRMED -> "Đang chuẩn bị hàng";
            case SHIPPING -> "Đang giao hàng";
            case COMPLETED -> "Đã hoàn thành";
            case CANCELLED -> "Đã hủy";
        };
    }

    private static Sort resolveSort(String sort) {
        if (sort == null || sort.isBlank() || "newest".equalsIgnoreCase(sort)) {
            return Sort.by(Sort.Order.desc("orderDate"), Sort.Order.desc("id"));
        }
        if ("oldest".equalsIgnoreCase(sort)) {
            return Sort.by(Sort.Order.asc("orderDate"), Sort.Order.asc("id"));
        }
        if ("amount_desc".equalsIgnoreCase(sort) || "value_desc".equalsIgnoreCase(sort)) {
            return Sort.by(Sort.Order.desc("totalAmount"), Sort.Order.desc("id"));
        }
        if ("amount_asc".equalsIgnoreCase(sort) || "value_asc".equalsIgnoreCase(sort)) {
            return Sort.by(Sort.Order.asc("totalAmount"), Sort.Order.asc("id"));
        }
        return Sort.by(Sort.Order.desc("orderDate"), Sort.Order.desc("id"));
    }

    private static int clampSize(int size) {
        if (size < 1) return 10;
        return Math.min(size, 100);
    }

    private static Double pctChange(long current, long previous) {
        if (previous == 0) {
            return current > 0 ? 100.0 : 0.0;
        }
        return Math.round(((current - previous) * 1000.0) / previous) / 10.0;
    }
}
