package com.borgsmotors.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.borgsmotors.entity.StockAlert;

/** Repolidon: low-stock alerts (table stock_alerts). */
public interface StockAlertRepository extends JpaRepository<StockAlert, Integer> {

    boolean existsByProductIdAndResolvedFalse(int productId);

    /** An open alert together with the product's CURRENT stock (null if the product is gone) and threshold. */
    interface OpenAlertRow {
        Integer getId();
        Integer getProductId();
        String getProductName();
        Integer getQuantityAtAlert();
        String getCreatedAt();
        Integer getCurrentStock();
        Integer getThreshold();
    }

    @Query(value = "SELECT a.id AS id, a.product_id AS productId, a.product_name AS productName,"
            + " a.quantity_at_alert AS quantityAtAlert, DATE_FORMAT(a.created_at, '%Y-%m-%dT%H:%i:%s') AS createdAt,"
            + " p.stock AS currentStock, COALESCE(s.low_stock_threshold, 3) AS threshold"
            + " FROM stock_alerts a"
            + " LEFT JOIN products p ON p.id = a.product_id"
            + " LEFT JOIN stock_settings s ON s.product_id = a.product_id"
            + " WHERE a.resolved = 0 ORDER BY a.created_at DESC, a.id DESC", nativeQuery = true)
    List<OpenAlertRow> findOpenWithCurrentStock();

    @Modifying
    @Query("update StockAlert a set a.resolved = true where a.id in :ids")
    int resolve(@Param("ids") Collection<Integer> ids);
}
