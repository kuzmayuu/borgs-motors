package com.borgsmotors.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.borgsmotors.entity.StockSetting;

/**
 * Repolidon: low-stock thresholds (table stock_settings) and the Inventory page list
 * (products with their stock and threshold; 3 when no threshold was set).
 */
public interface StockSettingRepository extends JpaRepository<StockSetting, Integer> {

    /** One row of the Inventory page. */
    interface InventoryRow {
        Integer getId();
        String getName();
        String getSize();
        String getBrand();
        Integer getStock();
        Integer getThreshold();
    }

    String INVENTORY_FROM = " FROM products p JOIN brands b ON b.id = p.brand_id"
            + " LEFT JOIN stock_settings s ON s.product_id = p.id"
            + " WHERE p.active = 1"
            + " AND (:search = '' OR p.name LIKE :like OR b.name LIKE :like OR p.size LIKE :like)"
            + " AND (:lowOnly = 0 OR p.stock <= COALESCE(s.low_stock_threshold, 3))";

    @Query(value = "SELECT COUNT(*)" + INVENTORY_FROM, nativeQuery = true)
    long countInventory(@Param("search") String search, @Param("like") String like, @Param("lowOnly") int lowOnly);

    /** Low ones first, then the smallest stock first. */
    @Query(value = "SELECT p.id AS id, p.name AS name, p.size AS size, b.name AS brand, p.stock AS stock,"
            + " COALESCE(s.low_stock_threshold, 3) AS threshold" + INVENTORY_FROM
            + " ORDER BY (p.stock <= COALESCE(s.low_stock_threshold, 3)) DESC, p.stock ASC, p.name, p.size"
            + " LIMIT :limit OFFSET :offset", nativeQuery = true)
    List<InventoryRow> inventory(@Param("search") String search, @Param("like") String like, @Param("lowOnly") int lowOnly,
                                 @Param("limit") int limit, @Param("offset") int offset);
}
