package com.stationery.shop.repository;

import com.stationery.shop.entity.OrderStatusLog;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OrderStatusLogRepository extends JpaRepository<OrderStatusLog, Long> {

    @EntityGraph(attributePaths = "changedBy")
    List<OrderStatusLog> findByOrderIdOrderByCreatedAtAscIdAsc(Long orderId);
}
