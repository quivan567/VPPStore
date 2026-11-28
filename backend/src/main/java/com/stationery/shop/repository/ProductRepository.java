package com.stationery.shop.repository;

import com.stationery.shop.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    /**
     * San pham dang ban (status = true) va loai cua no cung dang hien thi.
     * Truyen q = "" de bo qua tim kiem; categoryId = null de bo qua loc loai.
     */
    @Query("""
            select p from Product p join p.category c
            where p.status = true and c.status = true
              and (:categoryId is null or c.id = :categoryId)
              and (:q = '' or lower(p.name) like lower(concat('%', :q, '%'))
                           or lower(coalesce(p.description, '')) like lower(concat('%', :q, '%')))
            """)
    Page<Product> search(@Param("q") String q, @Param("categoryId") Long categoryId, Pageable pageable);

    @Query("select p from Product p join fetch p.category c where p.id = :id and p.status = true and c.status = true")
    Optional<Product> findActiveById(@Param("id") Long id);

    @Query("select p from Product p join fetch p.category c where p.status = true and c.status = true order by p.id")
    List<Product> findAllActive();

    /** 5 san pham dang ban co ton kho thap nhat (<= threshold) - dung cho Dashboard "sap het hang". */
    @Query("""
            select p from Product p join fetch p.category
            where p.status = true and p.quantity <= :threshold
            order by p.quantity asc, p.id asc
            """)
    List<Product> findLowStock(@Param("threshold") int threshold, Pageable pageable);

    /**
     * Checkout: tru kho nguyen tu (kiem tra + tru trong 1 cau UPDATE) de chong ban vuot kho khi dat dong thoi.
     * Tra ve 0 neu san pham da an hoac khong du hang. Khong clear persistence context (giu entity khac con managed).
     */
    @Modifying
    @Query("update Product p set p.quantity = p.quantity - :qty where p.id = :id and p.status = true and p.quantity >= :qty")
    int decreaseStock(@Param("id") Long id, @Param("qty") int qty);

    /** Huy don / giam so luong item: hoan ton kho. */
    @Modifying
    @Query("update Product p set p.quantity = p.quantity + :qty where p.id = :id")
    int increaseStock(@Param("id") Long id, @Param("qty") int qty);

    /**
     * Ton kho moi nhat da commit - dung cho thong bao loi checkout.
     * Checkout chay READ_COMMITTED nen cau doc thuong da thay ban moi nhat; FOR UPDATE chi la lop bao hiem
     * neu ham duoc goi trong transaction REPEATABLE READ (doc thuong khi do co the thay so cu theo snapshot).
     */
    @Query(value = "select quantity from products where id = :id for update", nativeQuery = true)
    Optional<Integer> findQuantityById(@Param("id") Long id);
}
