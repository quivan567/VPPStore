package com.stationery.shop.order;

import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.dto.OrderDto;
import com.stationery.shop.repository.OrderRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Don hang cua khach dang dang nhap. Map sang OrderDto ngay trong transaction vi open-in-view=false.
 * (Checkout se duoc them vao day o buoc sau.)
 */
@Service
public class OrderService {

    private final OrderRepository orders;
    private final CurrentUser currentUser;

    public OrderService(OrderRepository orders, CurrentUser currentUser) {
        this.orders = orders;
        this.currentUser = currentUser;
    }

    /** Tat ca don cua minh, moi nhat truoc (FE tu loc theo trang thai). */
    @Transactional(readOnly = true)
    public List<OrderDto> myOrders() {
        return orders.findByUserIdOrderByOrderDateDescIdDesc(currentUser.requireId()).stream()
                .map(o -> OrderDto.from(o, false))
                .toList();
    }

    /** Chi tiet 1 don cua minh. Don khong ton tai va don cua nguoi khac deu tra 404 (khong lo su ton tai). */
    @Transactional(readOnly = true)
    public OrderDto myOrder(Long id) {
        return orders.findByIdAndUserId(id, currentUser.requireId())
                .map(o -> OrderDto.from(o, false))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
    }
}
