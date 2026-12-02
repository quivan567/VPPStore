package com.stationery.shop.repository;

import com.stationery.shop.entity.Product;
import com.stationery.shop.catalog.CatalogDtos.ClassificationDto;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface ProductRepository extends JpaRepository<Product, Long> {

    String SALE_FILTER = " and (:onSale = false or p.originalPrice > p.price) ";

    String CLASSIFICATIONS = """
            select distinct new com.stationery.shop.catalog.CatalogDtos$ClassificationDto(c.id, p.brand, p.productType)
            from Product p join p.category c
            where (p.brand is not null or p.productType is not null)
            """;

    /**
     * San pham dang ban (status = true) va loai cua no cung dang hien thi.
     * Truyen q = "" de bo qua tim kiem; categoryId = null de bo qua loc loai.
     */
    String PUBLIC_CATALOG = """
            from Product p join p.category c
            where p.status = true and c.status = true
              and (:categoryId is null or c.id = :categoryId)
              and (:productType = '' or p.productType = :productType)
              and (:filterBrands = false or p.brand in :brands)
              and (:minPrice is null or p.price >= :minPrice)
              and (:maxPrice is null or p.price <= :maxPrice)
              and (:inStock = false or p.quantity > 0)
              and (:q = '' or lower(p.name) like lower(concat('%', :q, '%'))
                           or lower(coalesce(p.description, '')) like lower(concat('%', :q, '%')))
            """ + SALE_FILTER;

    @Query(value = "select p " + PUBLIC_CATALOG + """
            order by case when :bestSelling = true then (
                select coalesce(sum(i.quantity), 0) from OrderItem i
                where i.product = p and i.order.orderStatus = com.stationery.shop.entity.OrderStatus.COMPLETED
            ) else 0 end desc
            """, countQuery = "select count(p) " + PUBLIC_CATALOG)
    Page<Product> search(@Param("q") String q,
                         @Param("categoryId") Long categoryId,
                         @Param("productType") String productType,
                         @Param("onSale") boolean onSale,
                         @Param("filterBrands") boolean filterBrands,
                         @Param("brands") List<String> brands,
                         @Param("minPrice") BigDecimal minPrice,
                         @Param("maxPrice") BigDecimal maxPrice,
                         @Param("inStock") boolean inStock,
                         @Param("bestSelling") boolean bestSelling,
                         Pageable pageable);

    @Query(CLASSIFICATIONS + " and p.status = true and c.status = true " + SALE_FILTER)
    List<ClassificationDto> findPublicClassifications(@Param("onSale") boolean onSale);

    @Query(CLASSIFICATIONS)
    List<ClassificationDto> findAdminClassifications();

    @Query("select p from Product p join fetch p.category c where p.id = :id and p.status = true and c.status = true")
    Optional<Product> findActiveById(@Param("id") Long id);

    @Query("select p from Product p join fetch p.category c where p.status = true and c.status = true order by p.id")
    List<Product> findAllActive();

    @Query("select p from Product p join fetch p.category c where p.status = true and c.status = true and p.quantity > 0")
    List<Product> findAllActiveInStock();

    @Query("select p from Product p join fetch p.category c where p.status = true and c.status = true and p.quantity > 0 and p.id in :ids")
    List<Product> findActiveInStockByIds(@Param("ids") List<Long> ids);

    /** 5 san pham dang ban co ton kho thap nhat (<= threshold) - dung cho Dashboard "sap het hang". */
    @Query("""
            select p from Product p join fetch p.category
            where p.status = true and p.quantity <= :threshold
            order by p.quantity asc, p.id asc
            """)
    List<Product> findLowStock(@Param("threshold") int threshold, Pageable pageable);

    long countByStatus(boolean status);

    long countByQuantity(int quantity);

    long countByQuantityGreaterThanAndQuantityLessThanEqual(int minExclusive, int maxInclusive);

    long countByCategoryId(Long categoryId);

    boolean existsBySubcategoryIdAndBrandRefId(Long subcategoryId, Long brandId);

    @Query("select p from Product p join fetch p.category where p.id = :id")
    Optional<Product> findByIdWithCategory(@Param("id") Long id);

    /**
     * Admin: tim SP (gom ca an). stockFilter: null | IN_STOCK | LOW | OUT.
     * LOW = 1..lowThreshold; IN_STOCK = > lowThreshold; OUT = 0.
     * qId: tim dung theo id khi admin go ma SP-12 / 12.
     */
    @Query("""
            select p from Product p join p.category c
            where (:status is null or p.status = :status)
              and (:categoryId is null or c.id = :categoryId)
              and (:minPrice is null or p.price >= :minPrice)
              and (:maxPrice is null or p.price <= :maxPrice)
              and (
                :stockFilter is null
                or (:stockFilter = 'OUT' and p.quantity = 0)
                or (:stockFilter = 'LOW' and p.quantity > 0 and p.quantity <= :lowThreshold)
                or (:stockFilter = 'IN_STOCK' and p.quantity > :lowThreshold)
              )
              and (:q = '' or lower(p.name) like lower(concat('%', :q, '%'))
                           or (:qId is not null and p.id = :qId))
            """)
    Page<Product> searchAdmin(@Param("q") String q,
                              @Param("qId") Long qId,
                              @Param("categoryId") Long categoryId,
                              @Param("status") Boolean status,
                              @Param("stockFilter") String stockFilter,
                              @Param("lowThreshold") int lowThreshold,
                              @Param("minPrice") BigDecimal minPrice,
                              @Param("maxPrice") BigDecimal maxPrice,
                              Pageable pageable);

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
