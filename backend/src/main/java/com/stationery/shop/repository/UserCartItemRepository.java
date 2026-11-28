package com.stationery.shop.repository;

import com.stationery.shop.entity.UserCartItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserCartItemRepository extends JpaRepository<UserCartItem, Long> {

    List<UserCartItem> findAllByUser_IdOrderByIdAsc(Long userId);

    Optional<UserCartItem> findByUser_IdAndProduct_Id(Long userId, Long productId);

    void deleteByUser_IdAndProduct_Id(Long userId, Long productId);

    void deleteAllByUser_Id(Long userId);
}
