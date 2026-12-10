package com.borgsmotors.entity;

import jakarta.persistence.*;

/** Go: a group of parts inside a category, e.g. "Tires" or "Front Lights" (table part_groups). */
@Entity
@Table(name = "part_groups")
public class PartGroup {
    @Id
    private Integer id;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private Category category;
    private String name;
    private int sortOrder;

    public Integer getId() { return id; }
    public Category getCategory() { return category; }
    public String getName() { return name; }
    public int getSortOrder() { return sortOrder; }
}
