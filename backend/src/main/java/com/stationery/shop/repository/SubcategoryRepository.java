package com.stationery.shop.repository;

import com.stationery.shop.entity.Subcategory;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface SubcategoryRepository extends JpaRepository<Subcategory, Long> {
    @EntityGraph(attributePaths = "brands")
    List<Subcategory> findAllByOrderByCategoryIdAscNameAsc();

    Optional<Subcategory> findByCategoryIdAndName(Long categoryId, String name);

    boolean existsByCategoryId(Long categoryId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select s from Subcategory s where s.id = :id")
    Optional<Subcategory> findForUpdate(Long id);
}
