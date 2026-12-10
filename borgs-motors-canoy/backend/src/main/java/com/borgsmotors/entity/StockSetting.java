package com.borgsmotors.entity;

import jakarta.persistence.*;

/**
 * Repolidon: low-stock threshold for one product (table stock_settings).
 * A product with no row here uses the default (StockService.DEFAULT_THRESHOLD = 3).
 */
@Entity
@Table(name = "stock_settings")
public class StockSetting {
    @Id
    private Integer productId;
    private int lowStockThreshold;

    protected StockSetting() {
    }

    public StockSetting(int productId, int lowStockThreshold) {
        this.productId = productId;
        this.lowStockThreshold = lowStockThreshold;
    }

    public Integer getProductId() { return productId; }
    public int getLowStockThreshold() { return lowStockThreshold; }
}
