package com.borgsmotors.repository;

import com.borgsmotors.model.OrderRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OrderRepository extends JpaRepository<OrderRequest, Long> {
    List<OrderRequest> findAllByOrderByCreatedAtDesc();
}