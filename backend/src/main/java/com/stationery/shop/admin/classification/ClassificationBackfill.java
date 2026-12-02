package com.stationery.shop.admin.classification;

import jakarta.persistence.EntityManager;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class ClassificationBackfill implements ApplicationRunner {
    private final EntityManager db;

    public ClassificationBackfill(EntityManager db) {
        this.db = db;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        db.createNativeQuery("""
                INSERT IGNORE INTO subcategories (category_id, name)
                SELECT DISTINCT category_id, TRIM(product_type) FROM products
                WHERE subcategory_id IS NULL AND NULLIF(TRIM(product_type), '') IS NOT NULL
                """).executeUpdate();
        db.createNativeQuery("""
                INSERT IGNORE INTO brands (name)
                SELECT DISTINCT TRIM(brand) FROM products
                WHERE brand_id IS NULL AND NULLIF(TRIM(brand), '') IS NOT NULL
                """).executeUpdate();
        db.createNativeQuery("""
                INSERT IGNORE INTO subcategory_brands (subcategory_id, brand_id)
                SELECT DISTINCT s.id, b.id
                FROM products p
                JOIN subcategories s ON s.category_id = p.category_id AND s.name = TRIM(p.product_type)
                JOIN brands b ON b.name = TRIM(p.brand)
                WHERE p.subcategory_id IS NULL OR p.brand_id IS NULL
                """).executeUpdate();
        db.createNativeQuery("""
                UPDATE products p
                LEFT JOIN subcategories s ON s.category_id = p.category_id AND s.name = TRIM(p.product_type)
                LEFT JOIN brands b ON b.name = TRIM(p.brand)
                SET p.subcategory_id = COALESCE(p.subcategory_id, s.id),
                    p.brand_id = COALESCE(p.brand_id, b.id),
                    p.updated_at = p.updated_at
                WHERE (p.subcategory_id IS NULL AND s.id IS NOT NULL) OR (p.brand_id IS NULL AND b.id IS NOT NULL)
                """).executeUpdate();
    }
}
