package com.borgsmotors.entity;

import jakarta.persistence.*;

/** Canoy: one Davao City branch (table branches). */
@Entity
@Table(name = "branches")
public class Branch {
    @Id
    private Integer id;
    private String area;
    private String name;
    private String address;
    private String mapUrl;
    private String hours; // null until the client provides it
    private int sortOrder;

    public Integer getId() { return id; }
    public String getArea() { return area; }
    public String getName() { return name; }
    public String getAddress() { return address; }
    public String getMapUrl() { return mapUrl; }
    public String getHours() { return hours; }
    public int getSortOrder() { return sortOrder; }
}
