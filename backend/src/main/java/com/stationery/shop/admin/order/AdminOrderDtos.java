package com.stationery.shop.admin.order;

import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.PaymentStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/** Request body cho admin cap nhat don hang. */
public final class AdminOrderDtos {

    private AdminOrderDtos() {
    }

    public record StatusUpdateRequest(
            @NotNull(message = "Vui lòng chọn trạng thái đơn hàng") OrderStatus orderStatus,
            String note,
            String customerMessage
    ) {
    }

    public record ItemQuantityRequest(
            @NotNull(message = "Vui lòng nhập số lượng")
            @Min(value = 1, message = "Số lượng phải từ 1 trở lên")
            Integer quantity
    ) {
    }

    public record OrderStatsResponse(
            long totalOrders,
            long pendingOrders,
            long awaitingApprovalOrders,
            long processingOrders,
            long completedOrders,
            long cancelledOrders,
            Double totalChangePct,
            Double pendingChangePct,
            Double processingChangePct,
            Double completedChangePct
    ) {
    }
}
