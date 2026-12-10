package com.borgsmotors.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.borgsmotors.entity.Category;

/** Go: reads product categories (table categories). */
public interface CategoryRepository extends JpaRepository<Category, Integer> {

    /** Categories that have products on the website, with how many each has (COUNT + GROUP BY). */
    @Query("""
           select c.id as id, c.name as name, count(p.id) as productCount
           from Product p join p.category c
           where p.featured = true and p.active = true
           group by c.id, c.name, c.sortOrder
           order by c.sortOrder, c.name""")
    List<NameCount> findWithShownProductCounts();
}
