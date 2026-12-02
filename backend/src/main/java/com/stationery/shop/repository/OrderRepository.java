package com.stationery.shop.repository;

import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.PaymentStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Repository dung chung cho don hang (Dashboard, Checkout, Admin don hang...).
 * Thanh vien khac co the them phuong thuc moi, KHONG sua/xoa phuong thuc da co.
 */
public interface OrderRepository extends JpaRepository<Order, Long> {

    String AWAITING_APPROVAL = """
            (o.orderStatus = com.stationery.shop.entity.OrderStatus.PENDING
              and (o.paymentMethod = 'COD' or o.paymentStatus = com.stationery.shop.entity.PaymentStatus.PAID))
            """;

    /** Admin xoa tai khoan: da co don hang thi khong cho xoa (409). */
    boolean existsByUserId(Long userId);

    long countByUserId(Long userId);

    /** [userId, count] — dem don hang theo danh sach user (tranh N+1 o danh sach admin). */
    @Query("select o.user.id, count(o) from Order o where o.user.id in :ids group by o.user.id")
    List<Object[]> countGroupedByUserIds(@Param("ids") List<Long> ids);

    /** Tong tien cac don co trang thai chi dinh (0 neu khong co don nao). */
    @Query("select coalesce(sum(o.totalAmount), 0) from Order o where o.orderStatus = :status")
    BigDecimal sumTotalByStatus(@Param("status") OrderStatus status);

    /** [orderStatus, count] cho bieu do "Don hang theo trang thai". */
    @Query("select o.orderStatus, count(o) from Order o group by o.orderStatus")
    List<Object[]> countGroupedByStatus();

    long countByOrderStatus(OrderStatus status);

    long countByOrderDateGreaterThanEqual(LocalDateTime from);

    long countByOrderStatusAndOrderDateGreaterThanEqual(OrderStatus status, LocalDateTime from);

    @Query("select count(o) from Order o where " + AWAITING_APPROVAL)
    long countAwaitingApproval();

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

    /** Admin: chi tiet don (kem khach + items + product anh). */
    @EntityGraph(attributePaths = {"user", "items", "items.product"})
    @Query("select o from Order o where o.id = :id")
    Optional<Order> findDetailById(@Param("id") Long id);

    /**
     * Admin: tim don theo ma/ten/sdt/email, loc trang thai don + thanh toan + khoang ngay.
     * Truyen q = "" / status = null / paymentStatus = null / from|to = null de bo qua loc do.
     */
    @EntityGraph(attributePaths = "user")
    @Query("""
            select o from Order o join o.user u
            where (:status is null or o.orderStatus = :status)
              and (:paymentStatus is null or o.paymentStatus = :paymentStatus)
              and (:awaitingApproval = false or """ + AWAITING_APPROVAL + """
              )
              and (:from is null or o.orderDate >= :from)
              and (:to is null or o.orderDate <= :to)
              and (:q = '' or lower(o.orderCode) like lower(concat('%', :q, '%'))
                           or lower(o.recipientName) like lower(concat('%', :q, '%'))
                           or lower(coalesce(o.phone, '')) like lower(concat('%', :q, '%'))
                           or lower(u.fullName) like lower(concat('%', :q, '%'))
                           or lower(u.email) like lower(concat('%', :q, '%'))
                           or lower(coalesce(u.phone, '')) like lower(concat('%', :q, '%')))
            """)
    Page<Order> searchAdmin(@Param("q") String q,
                            @Param("status") OrderStatus status,
                            @Param("paymentStatus") PaymentStatus paymentStatus,
                            @Param("awaitingApproval") boolean awaitingApproval,
                            @Param("from") LocalDateTime from,
                            @Param("to") LocalDateTime to,
                            Pageable pageable);

    /** Khoa dong don (SELECT ... FOR UPDATE): thanh toan VNPay va job tu huy don khong chay chong nhau. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o where o.id = :id")
    Optional<Order> findForUpdateById(@Param("id") Long id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from Order o where o.id = :id and o.user.id = :userId")
    Optional<Order> findForUpdateByIdAndUserId(@Param("id") Long id, @Param("userId") Long userId);

    /** Id cac don dang cho thanh toan online qua han (job tu huy + hoan kho). */
    @Query("""
            select o.id from Order o
            where o.paymentMethod = :method and o.paymentStatus = :paymentStatus
              and o.orderStatus = :status and o.paymentDeadline <= :before
            """)
    List<Long> findIdsAwaitingPayment(@Param("method") String method,
                                      @Param("paymentStatus") PaymentStatus paymentStatus,
                                      @Param("status") OrderStatus status,
                                      @Param("before") Instant before);

    List<Order> findByPaymentMethodAndPaymentStatusAndOrderStatusAndPaymentDeadlineIsNull(
            String paymentMethod, PaymentStatus paymentStatus, OrderStatus orderStatus);

    @Modifying
    @Query("""
            update Order o set o.paymentDeadline = :deadline, o.updatedAt = o.updatedAt
            where o.id = :id and o.paymentDeadline is null and o.paymentMethod = :method
              and o.paymentStatus = :paymentStatus and o.orderStatus = :orderStatus
            """)
    int setLegacyPaymentDeadline(@Param("id") Long id, @Param("deadline") Instant deadline,
                                 @Param("method") String method, @Param("paymentStatus") PaymentStatus paymentStatus,
                                 @Param("orderStatus") OrderStatus orderStatus);
}
