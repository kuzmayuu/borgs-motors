package com.borgsmotors.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.borgsmotors.entity.Payment;

/** Repolidon: saves and reads payments (table payments). */
public interface PaymentRepository extends JpaRepository<Payment, Integer> {
    Optional<Payment> findByOrderId(int orderId);
    Optional<Payment> findByTransactionCode(String transactionCode);
    boolean existsByTransactionCode(String transactionCode);
    /** How many codes today already has, e.g. prefix "TXN-20261211-". */
    long countByTransactionCodeStartingWith(String prefix);
}
