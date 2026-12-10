package com.borgsmotors.entity;

import jakarta.persistence.*;

/** Canoy: one shop phone number (table contact_numbers). */
@Entity
@Table(name = "contact_numbers")
public class ContactNumber {
    @Id
    private Integer id;
    private String number;
    private String carrier;
    private int sortOrder;

    public Integer getId() { return id; }
    public String getNumber() { return number; }
    public String getCarrier() { return carrier; }
    public int getSortOrder() { return sortOrder; }
}
