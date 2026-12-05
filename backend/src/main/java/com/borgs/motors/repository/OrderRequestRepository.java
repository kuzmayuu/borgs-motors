package com.borgs.motors.repository;

import com.borgs.motors.model.OrderRequest;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderRequestRepository extends JpaRepository<OrderRequest, Long> {

    long countByOrderNumberStartingWith(String prefix);

    List<OrderRequest> findAllByOrderByCreatedAtDesc();
}
