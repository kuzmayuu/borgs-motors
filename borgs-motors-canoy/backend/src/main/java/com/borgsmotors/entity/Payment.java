package com.borgsmotors.entity;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import jakarta.persistence.*;

/** Repolidon: the payment taken for an order (table payments). One payment per order. */
@Entity
@Table(name = "payments")
public class Payment {
    public static final List<String> METHODS = List.of("cash", "ewallet");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;
    private int orderId;
    private String transactionCode; // TXN-YYYYMMDD-#### (the number restarts every day)
    private String method;          // cash | ewallet
    private BigDecimal amountDue;
    private BigDecimal amountTendered;
    private BigDecimal changeDue;
    private String provider;        // 'GCash' for e-wallet
    private String referenceNo;     // e-wallet reference number
    @Column(insertable = false, updatable = false) // set by the database (DEFAULT CURRENT_TIMESTAMP)
    private LocalDateTime paidAt;

    protected Payment() {
    }

    public Payment(int orderId, String transactionCode, String method, BigDecimal amountDue, BigDecimal amountTendered,
                   BigDecimal changeDue, String provider, String referenceNo) {
        this.orderId = orderId;
        this.transactionCode = transactionCode;
        this.method = method;
        this.amountDue = amountDue;
        this.amountTendered = amountTendered;
        this.changeDue = changeDue;
        this.provider = provider;
        this.referenceNo = referenceNo;
    }

    public Integer getId() { return id; }
    public int getOrderId() { return orderId; }
    public String getTransactionCode() { return transactionCode; }
    public String getMethod() { return method; }
    public BigDecimal getAmountDue() { return amountDue; }
    public BigDecimal getAmountTendered() { return amountTendered; }
    public BigDecimal getChangeDue() { return changeDue; }
    public String getProvider() { return provider; }
    public String getReferenceNo() { return referenceNo; }
    public LocalDateTime getPaidAt() { return paidAt; }
}
