package com.stationery.shop.order;

import com.stationery.shop.dto.OrderDto;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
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

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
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
}
