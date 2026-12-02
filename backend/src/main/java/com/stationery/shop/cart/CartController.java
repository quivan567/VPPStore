package com.stationery.shop.cart;

import com.stationery.shop.cart.CartDtos.AddRequest;
import com.stationery.shop.cart.CartDtos.CartDto;
import com.stationery.shop.cart.CartDtos.QuantityRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final CartService cartService;

    public CartController(CartService cartService) {
        this.cartService = cartService;
    }

    @GetMapping
    public CartDto getCart(HttpSession session) {
        return cartService.getCart(session);
    }

    @PostMapping("/items")
    public CartDto addItem(@RequestBody AddRequest request, HttpSession session) {
        return cartService.addItem(request.productId(), request.quantity(), session);
    }

    @PatchMapping("/items/{productId}")
    public CartDto updateItem(@PathVariable Long productId,
                              @RequestBody QuantityRequest request,
                              HttpSession session) {
        return cartService.updateItem(productId, request.quantity(), session);
    }

    @DeleteMapping("/items/{productId}")
    public CartDto removeItem(@PathVariable Long productId, HttpSession session) {
        return cartService.removeItem(productId, session);
    }

    @DeleteMapping
    public CartDto clearCart(HttpSession session) {
        return cartService.clearCart(session);
    }
}
