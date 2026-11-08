package com.stationery.shop.repository;

import com.stationery.shop.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    List<Category> findByStatusTrueOrderByIdAsc();
}
