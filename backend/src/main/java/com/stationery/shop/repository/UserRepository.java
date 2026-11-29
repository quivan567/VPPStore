package com.stationery.shop.repository;

import com.stationery.shop.entity.Role;
import com.stationery.shop.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    /** Dung khi sua email: co tai khoan KHAC dang dung email nay khong. */
    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    long countByRole(Role role);

    long countByRoleAndStatus(Role role, boolean status);

    long countByRoleAndCreatedAtGreaterThanEqual(Role role, LocalDateTime from);

    /**
     * Admin: tim tai khoan theo q (ten/email/sdt) hoac loc rieng name/email/phone,
     * loc role/status/khoang ngay dang ky. Truyen chuoi rong / null de bo qua loc do.
     */
    @Query("""
            select u from User u
            where (:role is null or u.role = :role)
              and (:status is null or u.status = :status)
              and (:from is null or u.createdAt >= :from)
              and (:to is null or u.createdAt <= :to)
              and (:q = '' or lower(u.fullName) like lower(concat('%', :q, '%'))
                           or lower(u.email) like lower(concat('%', :q, '%'))
                           or lower(coalesce(u.phone, '')) like lower(concat('%', :q, '%')))
              and (:name = '' or lower(u.fullName) like lower(concat('%', :name, '%')))
              and (:email = '' or lower(u.email) like lower(concat('%', :email, '%')))
              and (:phone = '' or lower(coalesce(u.phone, '')) like lower(concat('%', :phone, '%')))
            """)
    Page<User> searchAdmin(@Param("q") String q,
                           @Param("name") String name,
                           @Param("email") String email,
                           @Param("phone") String phone,
                           @Param("role") Role role,
                           @Param("status") Boolean status,
                           @Param("from") LocalDateTime from,
                           @Param("to") LocalDateTime to,
                           Pageable pageable);
}
