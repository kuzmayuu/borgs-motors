package com.borgsmotors.entity;

import jakarta.persistence.*;

/** Go: a product brand, e.g. "Motul" (table brands). */
@Entity
@Table(name = "brands")
public class Brand {
    @Id
    private Integer id;
    private String name;
    private boolean featured;
    private int sortOrder;

    public Integer getId() { return id; }
    public String getName() { return name; }
    public boolean isFeatured() { return featured; }
    public int getSortOrder() { return sortOrder; }
}
