package com.borgsmotors.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** A business contact number (table: contact_numbers). */
@Entity
@Table(name = "contact_numbers")
public class ContactNumber {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 30)
    private String number;

    @Column(length = 30)
    private String carrier;

    protected ContactNumber() {
    }

    public ContactNumber(String number, String carrier) {
        this.number = number;
        this.carrier = carrier;
    }

    public Long getId() { return id; }
    public String getNumber() { return number; }
    public String getCarrier() { return carrier; }
}
