package com.borgsmotors.entity;

import jakarta.persistence.*;

/** Go: a product category, e.g. "Oils & Fluids" (table categories). */
@Entity
@Table(name = "categories")
public class Category {
    @Id
    private Integer id;
    private String name;
    private int sortOrder;

    public Integer getId() { return id; }
    public String getName() { return name; }
    public int getSortOrder() { return sortOrder; }
}
