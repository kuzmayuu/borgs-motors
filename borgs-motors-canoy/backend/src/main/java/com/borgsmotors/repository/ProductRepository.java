package com.borgsmotors.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.borgsmotors.entity.Product;

import jakarta.persistence.LockModeType;

/**
 * Go (catalog) + Repolidon (admin products): reads and updates products (table products).
 * A product is "shown" on the website when featured = true AND active = true.
 * The search/filter conditions are built in ProductSpecifications.
 */
public interface ProductRepository extends JpaRepository<Product, Integer>, JpaSpecificationExecutor<Product> {

    /** One page of products matching the filters; brand and category are loaded in the same query. */
    @Override
    @EntityGraph(attributePaths = {"brand", "category"})
    Page<Product> findAll(Specification<Product> spec, Pageable pageable);

    @Query("select p from Product p join fetch p.brand join fetch p.category "
         + "where p.id = :id and p.featured = true and p.active = true")
    Optional<Product> findShownById(@Param("id") int id);

    /** Other shown products in the same category, in-stock first. */
    @Query("select p from Product p join fetch p.brand join fetch p.category "
         + "where p.featured = true and p.active = true and p.category.id = :categoryId and p.id <> :excludeId "
         + "order by case when p.stock > 0 then 1 else 0 end desc, p.name")
    List<Product> findRelated(@Param("categoryId") int categoryId, @Param("excludeId") int excludeId, Pageable limit);

    /** In-stock shown products, most expensive first (Home page). */
    @Query("select p from Product p join fetch p.brand join fetch p.category "
         + "where p.featured = true and p.active = true and p.stock > 0 order by p.price desc")
    List<Product> findFeatured(Pageable limit);

    /** Shown products by id (checkout). */
    @Query("select p from Product p where p.featured = true and p.active = true and p.id in :ids")
    List<Product> findShownByIds(@Param("ids") Collection<Integer> ids);

    /** Admin: any product (shown or hidden), with brand and category. */
    @Query("select p from Product p join fetch p.brand join fetch p.category where p.id = :id")
    Optional<Product> findForAdminById(@Param("id") int id);

    /** Repolidon (payments): locks these products until the transaction ends, so stock is changed safely. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.id in :ids")
    List<Product> lockByIds(@Param("ids") Collection<Integer> ids);
}
