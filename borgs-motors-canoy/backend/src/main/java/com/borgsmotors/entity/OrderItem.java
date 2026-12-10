package com.borgsmotors.entity;

import java.math.BigDecimal;
import java.math.RoundingMode;

import jakarta.persistence.*;

/** Repolidon: one line of an order (table order_items). Name and price are kept as they were when ordered. */
@Entity
@Table(name = "order_items")
public class OrderItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id")
    private Order order;
    private int productId; // no foreign key on purpose: products is re-created when go_products.sql is imported
    private String productName;
    private BigDecimal unitPrice;
    private int quantity;

    protected OrderItem() {
    }

    public OrderItem(int productId, String productName, BigDecimal unitPrice, int quantity) {
        this.productId = productId;
        this.productName = productName;
        this.unitPrice = unitPrice;
        this.quantity = quantity;
    }

    public BigDecimal getLineTotal() {
        return unitPrice.multiply(BigDecimal.valueOf(quantity)).setScale(2, RoundingMode.HALF_UP);
    }

    void setOrder(Order order) { this.order = order; }
    public Integer getId() { return id; }
    public int getProductId() { return productId; }
    public String getProductName() { return productName; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public int getQuantity() { return quantity; }
}
