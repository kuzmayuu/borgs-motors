package com.borgsmotors.repository;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

import org.springframework.data.jpa.domain.Specification;

import com.borgsmotors.entity.Brand;
import com.borgsmotors.entity.Category;
import com.borgsmotors.entity.Product;

import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;

/**
 * The WHERE conditions for the product lists (search, filters, visibility), built as JPA Specifications.
 * Every user value is sent as a query parameter, never pasted into the SQL (no SQL injection).
 */
public final class ProductSpecifications {

    private ProductSpecifications() {
    }

    /** Customer catalog filters. null ids = no filter; empty ids = nothing matches. */
    public record CatalogFilter(String search, List<Integer> categoryIds, List<Integer> brandIds,
                                String availability, BigDecimal minPrice, BigDecimal maxPrice) {
    }

    public static Specification<Product> catalog(CatalogFilter f) {
        return (root, query, cb) -> {
            Join<Product, Brand> b = root.join("brand");
            Join<Product, Category> c = root.join("category");
            List<Predicate> where = new ArrayList<>();
            where.add(cb.isTrue(root.get("featured")));
            where.add(cb.isTrue(root.get("active")));
            if (!f.search().isEmpty()) {
                String like = like(f.search());
                where.add(cb.or(
                        cb.like(root.get("name"), like, '\\'),
                        cb.like(b.get("name"), like, '\\'),
                        cb.like(c.get("name"), like, '\\'),
                        cb.like(root.get("size"), like, '\\'),
                        cb.like(root.get("measurements"), like, '\\'),
                        cb.like(root.get("fits"), like, '\\')));
            }
            if (f.categoryIds() != null) {
                where.add(f.categoryIds().isEmpty() ? cb.disjunction() : c.get("id").in(f.categoryIds()));
            }
            if (f.brandIds() != null) {
                where.add(f.brandIds().isEmpty() ? cb.disjunction() : b.get("id").in(f.brandIds()));
            }
            Expression<Integer> stock = root.get("stock");
            if ("available".equals(f.availability())) {
                where.add(cb.gt(stock, 0));
            } else if ("out".equals(f.availability())) {
                where.add(cb.le(stock, 0));
            }
            if (f.minPrice() != null) {
                where.add(cb.ge(root.get("price"), f.minPrice()));
            }
            if (f.maxPrice() != null) {
                where.add(cb.le(root.get("price"), f.maxPrice()));
            }
            return cb.and(where.toArray(Predicate[]::new));
        };
    }

    /** Admin list: search name / brand / size, and visibility 'shown' | 'hidden' | anything else = all. */
    public static Specification<Product> admin(String search, String visibility) {
        return (root, query, cb) -> {
            Join<Product, Brand> b = root.join("brand");
            List<Predicate> where = new ArrayList<>();
            if (!search.isEmpty()) {
                String like = like(search);
                where.add(cb.or(
                        cb.like(root.get("name"), like, '\\'),
                        cb.like(b.get("name"), like, '\\'),
                        cb.like(root.get("size"), like, '\\')));
            }
            Predicate shown = cb.and(cb.isTrue(root.get("featured")), cb.isTrue(root.get("active")));
            if ("shown".equals(visibility)) {
                where.add(shown);
            } else if ("hidden".equals(visibility)) {
                where.add(cb.not(shown));
            }
            return cb.and(where.toArray(Predicate[]::new));
        };
    }

    /** "%tire%" with % and _ typed by the user treated as normal characters. */
    public static String like(String s) {
        return "%" + s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%";
    }
}
