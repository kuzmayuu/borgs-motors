package com.borgsmotors.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.borgsmotors.entity.Brand;

/** Go: reads product brands (table brands). */
public interface BrandRepository extends JpaRepository<Brand, Integer> {

    /** Brands that have products on the website, with how many each has (COUNT + GROUP BY). */
    @Query("""
           select b.id as id, b.name as name, count(p.id) as productCount
           from Product p join p.brand b
           where p.featured = true and p.active = true
           group by b.id, b.name
           order by b.name""")
    List<NameCount> findWithShownProductCounts();
}
