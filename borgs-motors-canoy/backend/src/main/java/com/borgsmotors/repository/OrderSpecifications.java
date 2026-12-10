package com.borgsmotors.repository;

import java.util.ArrayList;
import java.util.List;

import org.springframework.data.jpa.domain.Specification;

import com.borgsmotors.entity.Order;

import jakarta.persistence.criteria.Predicate;

/** Repolidon: WHERE conditions for the admin order list. Empty status / search = no filter. */
public final class OrderSpecifications {

    private OrderSpecifications() {
    }

    public static Specification<Order> search(String status, String search) {
        return (root, query, cb) -> {
            List<Predicate> where = new ArrayList<>();
            if (!status.isEmpty()) {
                where.add(cb.equal(root.get("status"), status));
            }
            if (!search.isEmpty()) {
                String like = ProductSpecifications.like(search);
                where.add(cb.or(
                        cb.like(root.get("referenceNumber"), like, '\\'),
                        cb.like(root.get("customerName"), like, '\\'),
                        cb.like(root.get("contactNumber"), like, '\\')));
            }
            return cb.and(where.toArray(Predicate[]::new));
        };
    }
}
