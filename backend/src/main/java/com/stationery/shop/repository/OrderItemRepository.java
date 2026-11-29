package com.stationery.shop.repository;

import com.stationery.shop.entity.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderItemRepository extends JpaRepository<OrderItem, Long> {

    /** Admin xoa san pham: da nam trong don hang thi khong cho xoa (409). */
    boolean existsByProductId(Long productId);
}
