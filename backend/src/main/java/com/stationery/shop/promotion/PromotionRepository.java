package com.stationery.shop.promotion;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

interface PromotionRepository extends JpaRepository<PromotionCampaign, Long> {

    @EntityGraph(attributePaths = {"items", "items.product"})
    List<PromotionCampaign> findAllByOrderByIdDesc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from PromotionCampaign c where c.id = :id")
    Optional<PromotionCampaign> findForUpdate(@Param("id") Long id);
}
