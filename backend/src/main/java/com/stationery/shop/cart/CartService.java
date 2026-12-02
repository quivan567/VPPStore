package com.stationery.shop.cart;

import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.cart.CartDtos.CartDto;
import com.stationery.shop.cart.CartDtos.CartItemDto;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.entity.Product;
import com.stationery.shop.entity.User;
import com.stationery.shop.entity.UserCartItem;
import com.stationery.shop.promotion.EffectivePrices;
import com.stationery.shop.repository.ProductRepository;
import com.stationery.shop.repository.UserCartItemRepository;
import jakarta.servlet.http.HttpSession;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class CartService {

    static final String SESSION_KEY = "VPP_CART";

    private final CurrentUser currentUser;
    private final ProductRepository productRepository;
    private final UserCartItemRepository userCartItems;

    public CartService(CurrentUser currentUser, ProductRepository productRepository,
                       UserCartItemRepository userCartItems) {
        this.currentUser = currentUser;
        this.productRepository = productRepository;
        this.userCartItems = userCartItems;
    }

    public CartDto getCart(HttpSession session) {
        if (currentUser.id().isPresent()) {
            User user = currentUser.requireEntity();
            migrateGuestCart(session, user);
            return buildAccountCart(user);
        }
        return buildCart(sessionCart(session), session);
    }

    public CartDto addItem(Long productId, Integer requestedQuantity, HttpSession session) {
        if (productId == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Thiếu mã sản phẩm");
        }
        int quantity = requestedQuantity == null ? 1 : requestedQuantity;
        if (quantity < 1) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Số lượng phải lớn hơn hoặc bằng 1");
        }

        Product product = activeProduct(productId);
        if (currentUser.id().isPresent()) {
            User user = currentUser.requireEntity();
            migrateGuestCart(session, user);
            UserCartItem item = userCartItems.findByUser_IdAndProduct_Id(user.getId(), productId)
                    .orElseGet(() -> newItem(user, product));
            int nextQuantity = item.getQuantity() + quantity;
            validateStock(product, nextQuantity);
            item.setQuantity(nextQuantity);
            userCartItems.save(item);
            return buildAccountCart(user);
        }

        Map<Long, Integer> cart = sessionCart(session);
        int nextQuantity = cart.getOrDefault(productId, 0) + quantity;
        validateStock(product, nextQuantity);
        cart.put(productId, nextQuantity);
        session.setAttribute(SESSION_KEY, cart);
        return buildCart(cart, session);
    }

    public CartDto updateItem(Long productId, Integer quantity, HttpSession session) {
        if (quantity == null || quantity < 1) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Số lượng phải lớn hơn hoặc bằng 1");
        }

        Product product = activeProduct(productId);
        validateStock(product, quantity);
        if (currentUser.id().isPresent()) {
            User user = currentUser.requireEntity();
            migrateGuestCart(session, user);
            UserCartItem item = userCartItems.findByUser_IdAndProduct_Id(user.getId(), productId)
                    .orElseGet(() -> newItem(user, product));
            item.setQuantity(quantity);
            userCartItems.save(item);
            return buildAccountCart(user);
        }

        Map<Long, Integer> cart = sessionCart(session);
        cart.put(productId, quantity);
        session.setAttribute(SESSION_KEY, cart);
        return buildCart(cart, session);
    }

    public CartDto removeItem(Long productId, HttpSession session) {
        if (currentUser.id().isPresent()) {
            User user = currentUser.requireEntity();
            migrateGuestCart(session, user);
            userCartItems.deleteByUser_IdAndProduct_Id(user.getId(), productId);
            return buildAccountCart(user);
        }

        Map<Long, Integer> cart = sessionCart(session);
        cart.remove(productId);
        session.setAttribute(SESSION_KEY, cart);
        return buildCart(cart, session);
    }

    public CartDto clearCart(HttpSession session) {
        if (currentUser.id().isPresent()) {
            User user = currentUser.requireEntity();
            migrateGuestCart(session, user);
            userCartItems.deleteAllByUser_Id(user.getId());
            return buildAccountCart(user);
        }

        session.removeAttribute(SESSION_KEY);
        return buildCart(new LinkedHashMap<>(), session);
    }

    private void migrateGuestCart(HttpSession session, User user) {
        Map<Long, Integer> guestCart = sessionCart(session);
        if (guestCart.isEmpty()) {
            return;
        }

        for (Map.Entry<Long, Integer> entry : guestCart.entrySet()) {
            var found = productRepository.findActiveById(entry.getKey());
            if (found.isEmpty()) {
                continue;
            }
            Product product = found.get();
            if (product.getQuantity() <= 0) {
                continue;
            }

            UserCartItem item = userCartItems.findByUser_IdAndProduct_Id(user.getId(), product.getId())
                    .orElseGet(() -> newItem(user, product));
            int quantity = item.getQuantity() + Math.max(entry.getValue(), 0);
            item.setQuantity(Math.min(quantity, product.getQuantity()));
            userCartItems.save(item);
        }
        session.removeAttribute(SESSION_KEY);
    }

    private CartDto buildAccountCart(User user) {
        List<UserCartItem> stored = userCartItems.findAllByUser_IdOrderByIdAsc(user.getId());
        LinkedHashMap<Long, CartItemDto> items = new LinkedHashMap<>();

        var prices = EffectivePrices.load(productRepository, stored.stream().map(item -> item.getProduct().getId()).toList());
        for (UserCartItem storedItem : stored) {
            var found = productRepository.findActiveById(storedItem.getProduct().getId());
            if (found.isEmpty() || found.get().getQuantity() <= 0) {
                userCartItems.delete(storedItem);
                continue;
            }

            Product product = found.get();
            int quantity = Math.min(Math.max(storedItem.getQuantity(), 1), product.getQuantity());
            storedItem.setProduct(product);
            storedItem.setQuantity(quantity);
            items.put(product.getId(), toItemDto(product, quantity, prices.getOrDefault(product.getId(), product.getPrice())));
        }
        return toCart(items);
    }

    private CartDto buildCart(Map<Long, Integer> stored, HttpSession session) {
        LinkedHashMap<Long, Integer> clean = new LinkedHashMap<>();
        LinkedHashMap<Long, CartItemDto> items = new LinkedHashMap<>();

        var prices = EffectivePrices.load(productRepository, stored.keySet());
        for (Map.Entry<Long, Integer> entry : stored.entrySet()) {
            var found = productRepository.findActiveById(entry.getKey());
            if (found.isEmpty() || found.get().getQuantity() <= 0) {
                continue;
            }
            Product product = found.get();
            int quantity = Math.min(Math.max(entry.getValue(), 1), product.getQuantity());
            clean.put(product.getId(), quantity);
            items.put(product.getId(), toItemDto(product, quantity, prices.getOrDefault(product.getId(), product.getPrice())));
        }

        if (clean.isEmpty()) {
            session.removeAttribute(SESSION_KEY);
        } else if (!clean.equals(stored)) {
            session.setAttribute(SESSION_KEY, clean);
        }
        return toCart(items);
    }

    private CartDto toCart(Map<Long, CartItemDto> itemsByProduct) {
        List<CartItemDto> items = List.copyOf(itemsByProduct.values());
        int totalQuantity = items.stream().mapToInt(CartItemDto::quantity).sum();
        BigDecimal totalAmount = items.stream()
                .map(CartItemDto::subtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CartDto(items, totalQuantity, totalAmount);
    }

    private CartItemDto toItemDto(Product product, int quantity, BigDecimal price) {
        BigDecimal subtotal = price.multiply(BigDecimal.valueOf(quantity));
        return new CartItemDto(product.getId(), product.getName(), product.getImageUrl(),
                product.getCategory().getName(), price, quantity, product.getQuantity(), subtotal);
    }

    private UserCartItem newItem(User user, Product product) {
        UserCartItem item = new UserCartItem();
        item.setUser(user);
        item.setProduct(product);
        return item;
    }

    private Map<Long, Integer> sessionCart(HttpSession session) {
        Object value = session.getAttribute(SESSION_KEY);
        if (value instanceof Map<?, ?> map) {
            LinkedHashMap<Long, Integer> cart = new LinkedHashMap<>();
            map.forEach((key, quantity) -> {
                if (key instanceof Long id && quantity instanceof Integer count) {
                    cart.put(id, count);
                }
            });
            return cart;
        }
        return new LinkedHashMap<>();
    }

    private Product activeProduct(Long productId) {
        return productRepository.findActiveById(productId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Sản phẩm không tồn tại hoặc đã ngừng bán"));
    }

    private void validateStock(Product product, int quantity) {
        if (product.getQuantity() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Sản phẩm đã hết hàng");
        }
        if (quantity > product.getQuantity()) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "Số lượng vượt quá tồn kho. Chỉ còn " + product.getQuantity() + " sản phẩm");
        }
    }
}
