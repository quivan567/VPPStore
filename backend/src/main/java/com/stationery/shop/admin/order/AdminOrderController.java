package com.stationery.shop.admin.order;

import com.stationery.shop.admin.order.AdminOrderDtos.ItemQuantityRequest;
import com.stationery.shop.admin.order.AdminOrderDtos.OrderStatsResponse;
import com.stationery.shop.admin.order.AdminOrderDtos.StatusUpdateRequest;
import com.stationery.shop.catalog.CatalogDtos.PageResponse;
import com.stationery.shop.dto.OrderDto;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.PaymentStatus;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

/**
 * API quan ly don hang admin. Chi ADMIN (SecurityConfig: /api/admin/**).
 * Hop dong: docs/api-contract.md muc "Don hang".
 */
@RestController
@RequestMapping("/api/admin/orders")
public class AdminOrderController {

    private final AdminOrderService orderService;

    public AdminOrderController(AdminOrderService orderService) {
        this.orderService = orderService;
    }

    @GetMapping("/stats")
    public OrderStatsResponse stats() {
        return orderService.stats();
    }

    @GetMapping
    public PageResponse<OrderDto> list(
            @RequestParam(defaultValue = "") String q,
            @RequestParam(required = false) OrderStatus status,
            @RequestParam(required = false) PaymentStatus paymentStatus,
            @RequestParam(defaultValue = "false") boolean awaitingApproval,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "newest") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return orderService.list(q, status, paymentStatus, awaitingApproval, from, to, sort, page, size);
    }

    @GetMapping("/{id}")
    public OrderDto get(@PathVariable Long id) {
        return orderService.get(id);
    }

    @PatchMapping("/{id}/status")
    public OrderDto updateStatus(@PathVariable Long id, @Valid @RequestBody StatusUpdateRequest body) {
        return orderService.updateStatus(id, body);
    }

    @PatchMapping("/{id}/items/{itemId}")
    public OrderDto updateItem(@PathVariable Long id, @PathVariable Long itemId,
                               @Valid @RequestBody ItemQuantityRequest body) {
        return orderService.updateItemQuantity(id, itemId, body);
    }
}
