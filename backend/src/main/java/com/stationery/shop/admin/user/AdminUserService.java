package com.stationery.shop.admin.user;

import com.stationery.shop.admin.user.AdminUserDtos.AddressCard;
import com.stationery.shop.admin.user.AdminUserDtos.CreateAdminRequest;
import com.stationery.shop.admin.user.AdminUserDtos.StatusRequest;
import com.stationery.shop.admin.user.AdminUserDtos.UpdateUserRequest;
import com.stationery.shop.admin.user.AdminUserDtos.UserDetail;
import com.stationery.shop.admin.user.AdminUserDtos.UserStatsResponse;
import com.stationery.shop.admin.user.AdminUserDtos.UserSummary;
import com.stationery.shop.auth.CurrentUser;
import com.stationery.shop.catalog.CatalogDtos.PageResponse;
import com.stationery.shop.config.ApiException;
import com.stationery.shop.dto.OrderDto;
import com.stationery.shop.entity.Order;
import com.stationery.shop.entity.OrderStatus;
import com.stationery.shop.entity.Role;
import com.stationery.shop.entity.User;
import com.stationery.shop.repository.OrderRepository;
import com.stationery.shop.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/**
 * Quan ly tai khoan khach hang (admin): danh sach, thong ke, khoa/mo khoa, xoa.
 * Chi dung cac truong hien co tren bang users + thong ke tu orders.
 */
@Service
public class AdminUserService {

    private static final String EMAIL_TAKEN = "Email này đã được sử dụng";

    private final UserRepository users;
    private final OrderRepository orders;
    private final CurrentUser currentUser;
    private final PasswordEncoder encoder;

    public AdminUserService(UserRepository users, OrderRepository orders, CurrentUser currentUser,
                            PasswordEncoder encoder) {
        this.users = users;
        this.orders = orders;
        this.currentUser = currentUser;
        this.encoder = encoder;
    }

    @Transactional(readOnly = true)
    public UserStatsResponse stats() {
        long total = users.countByRole(Role.CUSTOMER);
        long active = users.countByRoleAndStatus(Role.CUSTOMER, true);
        long locked = users.countByRoleAndStatus(Role.CUSTOMER, false);

        LocalDateTime curFrom = LocalDate.now().minusDays(6).atStartOfDay();
        LocalDateTime prevFrom = LocalDate.now().minusDays(13).atStartOfDay();
        long newCustomers = users.countByRoleAndCreatedAtGreaterThanEqual(Role.CUSTOMER, curFrom);
        long prevNew = Math.max(0,
                users.countByRoleAndCreatedAtGreaterThanEqual(Role.CUSTOMER, prevFrom) - newCustomers);

        return new UserStatsResponse(total, newCustomers, active, locked, pctChange(newCustomers, prevNew));
    }

    @Transactional(readOnly = true)
    public PageResponse<UserSummary> list(String q, String name, String email, String phone,
                                          Role role, Boolean status,
                                          LocalDate fromDate, LocalDate toDate,
                                          String sort, int page, int size) {
        String query = blankToEmpty(q);
        String nameQ = blankToEmpty(name);
        String emailQ = blankToEmpty(email);
        String phoneQ = blankToEmpty(phone);
        LocalDateTime from = fromDate == null ? null : fromDate.atStartOfDay();
        LocalDateTime to = toDate == null ? null : toDate.atTime(LocalTime.MAX);

        var result = users.searchAdmin(query, nameQ, emailQ, phoneQ, role, status, from, to,
                PageRequest.of(Math.max(page, 0), clampSize(size), resolveSort(sort)));

        List<Long> ids = result.getContent().stream().map(User::getId).toList();
        Map<Long, Long> orderCounts = orderCountMap(ids);

        return PageResponse.of(result, u -> UserSummary.from(u, orderCounts.getOrDefault(u.getId(), 0L)));
    }

    @Transactional(readOnly = true)
    public UserDetail get(Long id) {
        User user = users.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản"));

        List<Order> userOrders = orders.findByUserIdOrderByOrderDateDescIdDesc(user.getId());
        long orderCount = userOrders.size();
        long completed = userOrders.stream().filter(o -> o.getOrderStatus() == OrderStatus.COMPLETED).count();
        long processing = userOrders.stream()
                .filter(o -> o.getOrderStatus() == OrderStatus.CONFIRMED || o.getOrderStatus() == OrderStatus.SHIPPING)
                .count();
        BigDecimal totalSpent = userOrders.stream()
                .filter(o -> o.getOrderStatus() == OrderStatus.COMPLETED)
                .map(Order::getTotalAmount)
                .filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new UserDetail(
                user.getId(), user.getFullName(), user.getEmail(), user.getPhone(), user.getAddress(),
                user.getRole(), user.isStatus(), user.getCreatedAt(), user.getUpdatedAt(),
                orderCount, totalSpent, completed, processing,
                buildAddresses(user, userOrders),
                userOrders.stream().map(o -> OrderDto.from(o, true)).toList()
        );
    }

    @Transactional
    public UserSummary update(Long id, UpdateUserRequest body) {
        User user = users.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản"));
        ensureNotSelfLock(user, body.status());

        user.setFullName(body.fullName().trim());
        user.setPhone(blankToNull(body.phone()));
        user.setAddress(blankToNull(body.address()));
        user.setStatus(body.status());
        users.save(user);

        return UserSummary.from(user, orders.countByUserId(user.getId()));
    }

    @Transactional
    public UserSummary setStatus(Long id, StatusRequest body) {
        User user = users.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản"));
        ensureNotSelfLock(user, body.status());
        user.setStatus(body.status());
        users.save(user);
        return UserSummary.from(user, orders.countByUserId(user.getId()));
    }

    @Transactional
    public UserSummary createAdmin(CreateAdminRequest body) {
        String email = body.email().trim();
        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.field(HttpStatus.CONFLICT, "email", EMAIL_TAKEN);
        }
        User user = new User();
        user.setFullName(body.fullName().trim());
        user.setEmail(email);
        user.setPassword(encoder.encode(body.password()));
        user.setPhone(blankToNull(body.phone()));
        user.setRole(Role.ADMIN);
        user.setStatus(true);
        try {
            user = users.saveAndFlush(user);
        } catch (DataIntegrityViolationException e) {
            throw ApiException.field(HttpStatus.CONFLICT, "email", EMAIL_TAKEN);
        }
        return UserSummary.from(user, 0);
    }

    @Transactional
    public void delete(Long id) {
        User user = users.findById(id)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản"));
        if (Objects.equals(user.getId(), currentUser.requireId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không thể xóa tài khoản đang đăng nhập");
        }
        if (orders.existsByUserId(user.getId())) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Không thể xóa tài khoản đã có đơn hàng. Hãy khóa tài khoản thay vì xóa.");
        }
        users.delete(user);
    }

    private void ensureNotSelfLock(User user, boolean newStatus) {
        if (!newStatus && Objects.equals(user.getId(), currentUser.requireId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không thể khóa tài khoản đang đăng nhập");
        }
    }

    private List<AddressCard> buildAddresses(User user, List<Order> userOrders) {
        Map<String, AddressCard> map = new LinkedHashMap<>();

        if (user.getAddress() != null && !user.getAddress().isBlank()) {
            String key = normalizeKey(user.getFullName(), user.getPhone(), user.getAddress());
            map.put(key, new AddressCard(user.getFullName(), user.getPhone(), user.getAddress().trim(), true, 0));
        }

        for (Order o : userOrders) {
            String addr = o.getShippingAddress();
            if (addr == null || addr.isBlank()) continue;
            String key = normalizeKey(o.getRecipientName(), o.getPhone(), addr);
            AddressCard existing = map.get(key);
            if (existing == null) {
                map.put(key, new AddressCard(o.getRecipientName(), o.getPhone(), addr.trim(), false, 1));
            } else {
                map.put(key, new AddressCard(
                        existing.recipientName(),
                        existing.phone(),
                        existing.shippingAddress(),
                        existing.fromProfile(),
                        existing.usageCount() + 1
                ));
            }
        }

        return new ArrayList<>(map.values());
    }

    private Map<Long, Long> orderCountMap(List<Long> ids) {
        Map<Long, Long> map = new HashMap<>();
        if (ids.isEmpty()) return map;
        for (Object[] row : orders.countGroupedByUserIds(ids)) {
            map.put((Long) row[0], (Long) row[1]);
        }
        return map;
    }

    private static Sort resolveSort(String sort) {
        return switch (sort == null ? "newest" : sort) {
            case "oldest" -> Sort.by(Sort.Direction.ASC, "createdAt", "id");
            case "name" -> Sort.by(Sort.Direction.ASC, "fullName", "id");
            default -> Sort.by(Sort.Direction.DESC, "createdAt", "id");
        };
    }

    private static int clampSize(int size) {
        if (size < 1) return 10;
        return Math.min(size, 100);
    }

    private static Double pctChange(long current, long previous) {
        if (previous == 0) return current == 0 ? 0.0 : null;
        return Math.round(((current - previous) * 1000.0) / previous) / 10.0;
    }

    private static String blankToEmpty(String s) {
        return s == null ? "" : s.trim();
    }

    private static String blankToNull(String s) {
        if (s == null) return null;
        String t = s.trim();
        return t.isEmpty() ? null : t;
    }

    private static String normalizeKey(String name, String phone, String address) {
        return (name == null ? "" : name.trim().toLowerCase()) + "|"
                + (phone == null ? "" : phone.trim()) + "|"
                + (address == null ? "" : address.trim().toLowerCase());
    }
}
