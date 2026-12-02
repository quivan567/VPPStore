package com.stationery.shop.order;

import com.stationery.shop.auth.AppUserDetails;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.Product;
import com.stationery.shop.entity.Role;
import com.stationery.shop.entity.User;
import com.stationery.shop.entity.UserCartItem;
import com.stationery.shop.mail.MailService;
import com.stationery.shop.repository.OrderRepository;
import com.stationery.shop.repository.ProductRepository;
import com.stationery.shop.repository.UserCartItemRepository;
import com.stationery.shop.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.support.TransactionTemplate;

import javax.sql.DataSource;
import java.sql.Connection;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * I1: 2 khach cung mua mon cuoi cung (ton kho = 1) -> dung 1 nguoi thanh cong, nguoi kia 400 (khong 500).
 * Can MariaDB + PostgreSQL dang chay. Chay trong IntelliJ (Working directory = backend, khong delegate sang Maven):
 * pom.xml co dinh excludedGroups=integration nen "mvnw test -Dgroups=integration" ra 0 test.
 *
 * KHONG dat @Transactional tren lop test: moi luong phai commit that thi moi tranh khoa dong products.
 * Moi thao tac ghi (doi ton kho, tao/xoa user, xoa don) di qua repository/EntityManager cua datasource MariaDB @Primary.
 */
@Tag("integration")
@SpringBootTest
class CheckoutConcurrencyIT {

    @Autowired OrderService orderService;
    @Autowired ProductRepository products;
    @Autowired UserRepository users;
    @Autowired UserCartItemRepository cartItems;
    @Autowired OrderRepository orders;
    @Autowired EntityManager entityManager;
    @Autowired DataSource dataSource;
    @Autowired TransactionTemplate tx;

    /** Khong gui mail that cho tai khoan test. */
    @MockitoBean MailService mailService;

    Long productId;
    int originalStock;
    final List<Long> testUserIds = new ArrayList<>();

    @BeforeEach
    void setUp() throws Exception {
        assertDatasourceIsMariaDb();

        // given: 1 san pham dang ban trong seed, luu ton goc roi dat ton = 1
        Product product = products.findAllActive().getFirst();
        productId = product.getId();
        originalStock = product.getQuantity();
        System.out.println("[IT] San pham test id=" + productId + ", ton goc=" + originalStock);
        setStock(productId, 1);

        // given: 2 khach moi, moi nguoi co mon do trong gio
        for (int i = 0; i < 2; i++) {
            User u = createTestUser();
            testUserIds.add(u.getId());
            addToCart(u, productId, 1);
        }
    }

    @AfterEach
    void cleanUp() {
        // Tra ton kho trong finally: xoa du lieu loi thi van tra ton kho
        try {
            deleteTestData(testUserIds);
        } finally {
            if (productId != null) {
                setStock(productId, originalStock);
            }
        }

        // Kiem tra da don sach va tra ton kho
        for (Long userId : testUserIds) {
            assertTrue(users.findById(userId).isEmpty(), "User test chua bi xoa: " + userId);
        }
        assertEquals(originalStock, currentStock(productId), "Ton kho chua tra ve gia tri goc");
    }

    /**
     * Xoa du lieu cua user test theo dung thu tu khoa ngoai, flush sau moi buoc.
     * DB that do Hibernate (ddl-auto=update) tao khoa ngoai RESTRICT (chi order_items -> orders la CASCADE),
     * khac voi ON DELETE CASCADE trong schema.sql, nen khong dua vao cascade cua DB.
     * Cac bang tro toi orders: notifications, coupon_usages, order_status_logs, order_items, payment_transactions.
     * Cac bang tro toi users: notifications, coupon_usages, order_status_logs.changed_by, orders, user_cart_items,
     * password_reset_tokens.
     */
    private void deleteTestData(List<Long> userIds) {
        if (userIds.isEmpty()) {
            return;
        }
        tx.executeWithoutResult(s -> {
            List<Long> orderIds = entityManager.createQuery(
                            "select o.id from Order o where o.user.id in :users", Long.class)
                    .setParameter("users", userIds).getResultList();
            List<Long> orderParam = orderIds.isEmpty() ? List.of(-1L) : orderIds;

            bulk("delete from Notification n where n.user.id in :users or n.order.id in :orders", userIds, orderParam);
            bulk("delete from CouponUsage u where u.user.id in :users or u.order.id in :orders", userIds, orderParam);
            bulk("delete from OrderStatusLog l where l.order.id in :orders or l.changedBy.id in :users", userIds, orderParam);
            bulk("delete from OrderItem i where i.order.id in :orders", null, orderParam);
            bulk("delete from PaymentTransaction p where p.order.id in :orders", null, orderParam);
            bulk("delete from Order o where o.id in :orders", null, orderParam);
            bulk("delete from UserCartItem c where c.user.id in :users", userIds, null);
            bulk("delete from PasswordResetToken t where t.user.id in :users", userIds, null);
            bulk("delete from User u where u.id in :users", userIds, null);
        });
    }

    private void bulk(String jpql, List<Long> userIds, List<Long> orderIds) {
        var query = entityManager.createQuery(jpql);
        if (userIds != null) {
            query.setParameter("users", userIds);
        }
        if (orderIds != null) {
            query.setParameter("orders", orderIds);
        }
        int deleted = query.executeUpdate();
        entityManager.flush();
        System.out.println("[IT] Don dep: " + deleted + " dong <- " + jpql);
    }

    @Test
    void i1_haiNguoiCungMuaMonCuoiCungChiMotNguoiThanhCong() throws Exception {
        // given: 2 luong cho cung mot hieu lenh
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        List<Future<Object>> futures = new ArrayList<>();
        for (Long userId : testUserIds) {
            futures.add(pool.submit(() -> checkoutAs(userId, start)));
        }

        // when
        start.countDown();
        List<Object> results = new ArrayList<>();
        for (Future<Object> f : futures) {
            results.add(f.get(30, TimeUnit.SECONDS));
        }
        pool.shutdown();

        // then: dung 1 thanh cong, 1 loi 400 (khong co loi 500 / ngoai le khac)
        List<Object> successes = results.stream().filter(r -> r instanceof com.stationery.shop.dto.OrderDto).toList();
        List<Object> failures = results.stream().filter(r -> !(r instanceof com.stationery.shop.dto.OrderDto)).toList();
        assertEquals(1, successes.size(), "Ket qua: " + results);
        assertEquals(1, failures.size(), "Ket qua: " + results);
        ApiException loser = assertInstanceOf(ApiException.class, failures.getFirst(), "Loi khong mong doi: " + failures);
        assertEquals(400, loser.getStatus().value());
        // Den sau khi nguoi thang commit -> gio bi loc het hang -> "gio trong"; den cung luc -> decreaseStock = 0
        assertTrue(loser.getMessage().equals("Giỏ hàng đang trống") || loser.getMessage().contains("đã hết hàng"),
                "Thong bao: " + loser.getMessage());

        // then: ton kho = 0, chi 1 don moi
        assertEquals(0, currentStock(productId));
        long totalOrders = testUserIds.stream()
                .mapToLong(id -> orders.findByUserIdOrderByOrderDateDescIdDesc(id).size()).sum();
        assertEquals(1, totalOrders);

        // then: gio nguoi thua con nguyen (rollback), gio nguoi thang da xoa
        int loserIndex = results.indexOf(failures.getFirst());
        Long loserId = testUserIds.get(loserIndex);
        Long winnerId = testUserIds.get(1 - loserIndex);
        List<UserCartItem> loserCart = cartItems.findAllByUser_IdOrderByIdAsc(loserId);
        assertEquals(1, loserCart.size());
        assertEquals(1, loserCart.getFirst().getQuantity());
        assertTrue(cartItems.findAllByUser_IdOrderByIdAsc(winnerId).isEmpty());
        Order winnerOrder = orders.findByUserIdOrderByOrderDateDescIdDesc(winnerId).getFirst();
        assertEquals(1, winnerOrder.getItems().size());
    }

    // ===================== Helper =====================

    /** Chay checkout trong luong rieng voi SecurityContext cua user do. Tra ve OrderDto hoac ngoai le. */
    private Object checkoutAs(Long userId, CountDownLatch start) throws InterruptedException {
        User u = users.findById(userId).orElseThrow();
        AppUserDetails details = new AppUserDetails(u);
        SecurityContextHolder.getContext().setAuthentication(
                UsernamePasswordAuthenticationToken.authenticated(details, null, details.getAuthorities()));
        try {
            start.await();
            return orderService.checkout(
                    new CheckoutRequest("Khách IT", "0900000001", "1 Võ Văn Ngân", null, "COD", null),
                    new MockHttpSession());
        } catch (Exception e) {
            return e;
        } finally {
            SecurityContextHolder.clearContext();
        }
    }

    /** Chan truoc khi ghi: datasource JPA phai la MariaDB, khong phai Postgres (pgvector). */
    private void assertDatasourceIsMariaDb() throws Exception {
        try (Connection c = dataSource.getConnection()) {
            String url = c.getMetaData().getURL();
            String product = c.getMetaData().getDatabaseProductName();
            System.out.println("[IT] Datasource @Primary: " + url + " (" + product + ")");
            assertTrue(url.startsWith("jdbc:mariadb:"), "Datasource khong phai MariaDB: " + url);
        }
        Object version = entityManager.createNativeQuery("select version()").getSingleResult();
        System.out.println("[IT] EntityManager version(): " + version);
        assertTrue(version.toString().contains("MariaDB"), "EntityManager khong noi MariaDB: " + version);
    }

    private void setStock(Long id, int quantity) {
        tx.executeWithoutResult(s -> {
            Product p = products.findById(id).orElseThrow();
            p.setQuantity(quantity);
        });
    }

    private int currentStock(Long id) {
        return products.findById(id).orElseThrow().getQuantity();
    }

    private User createTestUser() {
        User u = new User();
        u.setFullName("Khách IT");
        u.setEmail("it-" + UUID.randomUUID().toString().substring(0, 8) + "@test.local");
        u.setPassword("x");
        u.setRole(Role.CUSTOMER);
        u.setStatus(true);
        return users.save(u);
    }

    private void addToCart(User u, Long pid, int qty) {
        tx.executeWithoutResult(s -> {
            UserCartItem item = new UserCartItem();
            item.setUser(u);
            item.setProduct(products.findById(pid).orElseThrow());
            item.setQuantity(qty);
            cartItems.save(item);
        });
    }
}
