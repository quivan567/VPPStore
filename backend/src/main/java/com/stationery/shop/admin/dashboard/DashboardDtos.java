package com.stationery.shop.admin.dashboard;

import com.stationery.shop.catalog.CatalogDtos.ProductDto;
import com.stationery.shop.dto.OrderDto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** Khop docs/api-contract.md muc "Dashboard". */
public final class DashboardDtos {

    private DashboardDtos() {
    }

    public record DailyRevenue(LocalDate date, BigDecimal revenue) {
    }

    public record DashboardResponse(long totalProducts, long totalCategories, long totalUsers, long totalOrders,
                                    long pendingOrders, long awaitingApprovalOrders, BigDecimal revenue,
                                    List<DailyRevenue> revenueLast7Days,
                                    Map<String, Long> ordersByStatus, List<ProductDto> lowStockProducts,
                                    List<OrderDto> recentOrders) {
    }
}
