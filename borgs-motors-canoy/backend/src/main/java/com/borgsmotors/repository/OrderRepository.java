package com.borgsmotors.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

import com.borgsmotors.entity.Order;

/** Repolidon: saves and reads orders with their items (tables orders, order_items). */
public interface OrderRepository extends JpaRepository<Order, Integer>, JpaSpecificationExecutor<Order> {
    boolean existsByReferenceNumber(String referenceNumber);

    /** Locks the order row until the transaction ends (SELECT ... FOR UPDATE), so two people cannot pay the same order. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from CustomerOrder o where o.id = :id")
    Optional<Order> findByIdForUpdate(@Param("id") int id);
}
