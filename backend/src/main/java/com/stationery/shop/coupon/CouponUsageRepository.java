package com.stationery.shop.coupon;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.Set;

public interface CouponUsageRepository extends JpaRepository<CouponUsage, Long> {

    boolean existsByCouponIdAndUserId(Long couponId, Long userId);

    Optional<CouponUsage> findByCouponIdAndUserId(Long couponId, Long userId);

    @Query("select u.coupon.id from CouponUsage u where u.user.id = :userId")
    Set<Long> findCouponIdsByUserId(@Param("userId") Long userId);
}
