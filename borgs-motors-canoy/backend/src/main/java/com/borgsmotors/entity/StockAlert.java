package com.borgsmotors.entity;

import jakarta.persistence.*;

/** Repolidon: created when a payment brings a product's stock down to its threshold (table stock_alerts). */
@Entity
@Table(name = "stock_alerts")
public class StockAlert {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;
    private int productId;
    private String productName;  // kept as it was when the alert was created
    private int quantityAtAlert;
    private boolean resolved;

    protected StockAlert() {
    }

    public StockAlert(int productId, String productName, int quantityAtAlert) {
        this.productId = productId;
        this.productName = productName;
        this.quantityAtAlert = quantityAtAlert;
    }

    public Integer getId() { return id; }
    public int getProductId() { return productId; }
    public String getProductName() { return productName; }
    public int getQuantityAtAlert() { return quantityAtAlert; }
    public boolean isResolved() { return resolved; }
}
