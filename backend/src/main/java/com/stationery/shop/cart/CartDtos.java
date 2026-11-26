package com.stationery.shop.cart;

import java.math.BigDecimal;
import java.util.List;

public final class CartDtos {

    private CartDtos() {
    }

    public record CartItemDto(Long productId, String name, String imageUrl, String categoryName,
                              BigDecimal unitPrice, int quantity, int stock, BigDecimal subtotal) {
    }

    public record CartDto(List<CartItemDto> items, int totalQuantity, BigDecimal totalAmount) {
    }

    public record AddRequest(Long productId, Integer quantity) {
    }

    public record QuantityRequest(Integer quantity) {
    }
}
