package com.stationery.shop.repository;

import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.OrderStatus;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Repository dung chung cho don hang (Dashboard, Checkout, Admin don hang...).
 * Thanh vien khac co the them phuong thuc moi, KHONG sua/xoa phuong thuc da co.
 */
public interface OrderRepository extends JpaRepository<Order, Long> {

    /** Admin xoa tai khoan: da co don hang thi khong cho xoa (409). */
    boolean existsByUserId(Long userId);

    /** Tong tien cac don co trang thai chi dinh (0 neu khong co don nao). */
    @Query("select coalesce(sum(o.totalAmount), 0) from Order o where o.orderStatus = :status")
    BigDecimal sumTotalByStatus(@Param("status") OrderStatus status);

    /** [orderStatus, count] cho bieu do "Don hang theo trang thai". */
    @Query("select o.orderStatus, count(o) from Order o group by o.orderStatus")
    List<Object[]> countGroupedByStatus();

    /** [orderDate, totalAmount] cua cac don tu moc 'from' tro di, tru don da huy - dung tinh doanh thu theo ngay. */
    @Query("select o.orderDate, o.totalAmount from Order o where o.orderDate >= :from and o.orderStatus <> :excluded")
    List<Object[]> findDateAndTotalSince(@Param("from") LocalDateTime from, @Param("excluded") OrderStatus excluded);

    /** 5 don moi nhat (kem nguoi dat) cho Dashboard. */
    @EntityGraph(attributePaths = "user")
    List<Order> findTop5ByOrderByOrderDateDescIdDesc();

    /** Lich su don cua 1 khach (kem items trong 1 query - tranh N+1), moi nhat truoc. */
    @EntityGraph(attributePaths = "items")
    List<Order> findByUserIdOrderByOrderDateDescIdDesc(Long userId);

    /** 1 don cua dung khach do (kem items); rong neu khong ton tai HOAC la don cua nguoi khac. */
    @EntityGraph(attributePaths = "items")
    Optional<Order> findByIdAndUserId(Long id, Long userId);
}
