package com.borgsmotors.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.*;

/**
 * Repolidon: an order request from the checkout (table orders) with its items.
 * The JPA entity name is "CustomerOrder" because ORDER is a reserved word in queries.
 */
@Entity(name = "CustomerOrder")
@Table(name = "orders")
public class Order {
    public static final List<String> STATUSES = List.of("pending", "contacted", "completed", "cancelled");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;
    private String referenceNumber;
    private String customerName;
    private String contactNumber;
    private String status = "pending";
    private BigDecimal total;
    @Column(insertable = false, updatable = false) // set by the database (DEFAULT CURRENT_TIMESTAMP)
    private LocalDateTime createdAt;
    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<OrderItem> items = new ArrayList<>();

    protected Order() {
    }

    public Order(String referenceNumber, String customerName, String contactNumber, BigDecimal total) {
        this.referenceNumber = referenceNumber;
        this.customerName = customerName;
        this.contactNumber = contactNumber;
        this.total = total;
    }

    public void addItem(OrderItem item) {
        item.setOrder(this);
        items.add(item);
    }

    public Integer getId() { return id; }
    public String getReferenceNumber() { return referenceNumber; }
    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }
    public String getContactNumber() { return contactNumber; }
    public void setContactNumber(String contactNumber) { this.contactNumber = contactNumber; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public BigDecimal getTotal() { return total; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public List<OrderItem> getItems() { return items; }
}
