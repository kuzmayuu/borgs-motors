package com.borgsmotors.repository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.data.jpa.domain.Specification;

import com.borgsmotors.entity.Booking;

import jakarta.persistence.criteria.Predicate;

/** Canoy: the filters of the admin booking list. */
public final class BookingSpecifications {
    private BookingSpecifications() {
    }

    /**
     * @param when     upcoming | past | all
     * @param status   one of Booking.STATUSES, or "" for any
     * @param date     one day, or null for any
     * @param branchId a branch id, or 0 for any
     * @param search   part of the reference, customer name, mobile number or motorcycle ("" for none)
     */
    public static Specification<Booking> filter(String when, LocalDate today, String status, LocalDate date,
                                                int branchId, String search) {
        return (root, query, cb) -> {
            List<Predicate> p = new ArrayList<>();
            if ("upcoming".equals(when)) {
                p.add(cb.greaterThanOrEqualTo(root.get("bookingDate"), today));
            } else if ("past".equals(when)) {
                p.add(cb.lessThan(root.get("bookingDate"), today));
            }
            if (Booking.STATUSES.contains(status)) {
                p.add(cb.equal(root.get("status"), status));
            }
            if (date != null) {
                p.add(cb.equal(root.get("bookingDate"), date));
            }
            if (branchId > 0) {
                p.add(cb.equal(root.get("branchId"), branchId));
            }
            if (!search.isEmpty()) {
                String like = "%" + search.toLowerCase(Locale.ROOT).replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
                p.add(cb.or(
                        cb.like(cb.lower(root.get("reference")), like, '\\'),
                        cb.like(cb.lower(root.get("customerName")), like, '\\'),
                        cb.like(cb.lower(root.get("contactNumber")), like, '\\'),
                        cb.like(cb.lower(root.get("motorcycle")), like, '\\')));
            }
            return cb.and(p.toArray(new Predicate[0]));
        };
    }
}
