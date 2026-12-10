package com.borgsmotors.entity;

import jakarta.persistence.*;

/**
 * Canoy: a service the shop offers, e.g. repairs (table services).
 * Named ShopService so it is not confused with the service/ package (business logic classes).
 * isMain = true: main services; false: typical jobs shown as a checklist.
 */
@Entity
@Table(name = "services")
public class ShopService {
    @Id
    private Integer id;
    private String name;
    private String description;
    @Column(name = "is_main")
    private boolean main;
    private int sortOrder;

    public Integer getId() { return id; }
    public String getName() { return name; }
    public String getDescription() { return description; }
    public boolean isMain() { return main; }
    public int getSortOrder() { return sortOrder; }
}
