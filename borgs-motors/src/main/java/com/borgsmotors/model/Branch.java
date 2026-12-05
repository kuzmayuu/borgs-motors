package com.borgsmotors.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

/** One physical branch (table: branches). Canoy's module. */
@Entity
@Table(name = "branches")
public class Branch {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 60)
    private String area;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(nullable = false, length = 255)
    private String address;

    @Column(length = 500)
    private String mapUrl;

    /** Operating hours; null until the client provides them. */
    @Column(length = 120)
    private String hours;

    protected Branch() {
    }

    public Branch(String area, String name, String address, String mapUrl, String hours) {
        this.area = area;
        this.name = name;
        this.address = address;
        this.mapUrl = mapUrl;
        this.hours = hours;
    }

    public Long getId() { return id; }
    public String getArea() { return area; }
    public String getName() { return name; }
    public String getAddress() { return address; }
    public String getMapUrl() { return mapUrl; }
    public String getHours() { return hours; }
}
