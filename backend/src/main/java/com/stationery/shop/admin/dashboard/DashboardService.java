package com.stationery.shop.admin.dashboard;

import com.stationery.shop.admin.dashboard.DashboardDtos.DailyRevenue;
import com.stationery.shop.admin.dashboard.DashboardDtos.DashboardResponse;
import com.stationery.shop.catalog.CatalogDtos.ProductDto;
import com.stationery.shop.dto.OrderDto;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.Role;
import com.stationery.shop.repository.CategoryRepository;
import com.stationery.shop.repository.OrderRepository;
import com.stationery.shop.repository.ProductRepository;
import com.stationery.shop.repository.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Thong ke cho trang tong quan admin.
 * Quy uoc: totalUsers = so KHACH HANG; revenue = tong don COMPLETED; doanh thu 7 ngay khong tinh don huy;
 * "sap het hang" = san pham dang ban co ton kho <= 20.
 */
@Service
public class DashboardService {

    static final int LOW_STOCK_THRESHOLD = 20;

    private final ProductRepository products;
    private final CategoryRepository categories;
    private final UserRepository users;
    private final OrderRepository orders;

    public DashboardService(ProductRepository products, CategoryRepository categories, UserRepository users,
                            OrderRepository orders) {
        this.products = products;
        this.categories = categories;
        this.users = users;
        this.orders = orders;
    }

    @Transactional(readOnly = true)
    public DashboardResponse build() {
        Map<OrderStatus, Long> byStatus = new EnumMap<>(OrderStatus.class);
        for (Object[] row : orders.countGroupedByStatus()) {
            byStatus.put((OrderStatus) row[0], (Long) row[1]);
        }
        Map<String, Long> ordersByStatus = new LinkedHashMap<>();
        byStatus.forEach((status, count) -> ordersByStatus.put(status.name(), count));

        long totalOrders = byStatus.values().stream().mapToLong(Long::longValue).sum();

        List<ProductDto> lowStock = products.findLowStock(LOW_STOCK_THRESHOLD, PageRequest.of(0, 5)).stream()
                .map(ProductDto::from).toList();
        List<OrderDto> recent = orders.findTop5ByOrderByOrderDateDescIdDesc().stream()
                .map(o -> OrderDto.from(o, true)).toList();

        return new DashboardResponse(
                products.count(),
                categories.count(),
                users.countByRole(Role.CUSTOMER),
                totalOrders,
                byStatus.getOrDefault(OrderStatus.PENDING, 0L),
                orders.countAwaitingApproval(),
                orders.sumTotalByStatus(OrderStatus.COMPLETED),
                revenueLast7Days(),
                ordersByStatus,
                lowStock,
                recent);
    }

    /** 7 ngay gan nhat (cu -> moi), ngay khong co don co doanh thu 0. */
    private List<DailyRevenue> revenueLast7Days() {
        LocalDate today = LocalDate.now();
        LocalDate first = today.minusDays(6);
        Map<LocalDate, BigDecimal> perDay = new LinkedHashMap<>();
        for (int i = 0; i < 7; i++) {
            perDay.put(first.plusDays(i), BigDecimal.ZERO);
        }
        for (Object[] row : orders.findDateAndTotalSince(first.atStartOfDay(), OrderStatus.CANCELLED)) {
            LocalDate day = ((java.time.LocalDateTime) row[0]).toLocalDate();
            perDay.computeIfPresent(day, (d, sum) -> sum.add((BigDecimal) row[1]));
        }
        List<DailyRevenue> result = new ArrayList<>();
        perDay.forEach((day, sum) -> result.add(new DailyRevenue(day, sum)));
        return result;
    }
}
