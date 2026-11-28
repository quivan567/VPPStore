package com.stationery.shop.repository;

import com.stationery.shop.entity.PaymentTransaction;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PaymentTransactionRepository extends JpaRepository<PaymentTransaction, Long> {

    /**
     * Khoa dong giao dich (SELECT ... FOR UPDATE): IPN va trang return co the den cung luc,
     * khoa de chi 1 ben cap nhat don.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @EntityGraph(attributePaths = {"order", "order.user"})
    @Query("select t from PaymentTransaction t where t.txnRef = :txnRef")
    Optional<PaymentTransaction> findForUpdate(@Param("txnRef") String txnRef);
}
