package com.stationery.shop.repository;

import com.stationery.shop.entity.Role;
import com.stationery.shop.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    /** Dung khi sua email: co tai khoan KHAC dang dung email nay khong. */
    boolean existsByEmailIgnoreCaseAndIdNot(String email, Long id);

    long countByRole(Role role);
}
