package com.borgsmotors.entity;

import java.math.BigDecimal;

import jakarta.persistence.*;

/**
 * Go: one item the shop sells (table products).
 * "Shown" on the website = featured AND active. The stock count gives "Available" / "Out of Stock".
 */
@Entity
@Table(name = "products")
public class Product {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;
    private String name;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "brand_id")
    private Brand brand;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private Category category;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "part_group_id")
    private PartGroup partGroup;
    private String fits; // motorcycle make the part fits (Honda, Yamaha ...)
    private String size;
    private String measurements;
    private BigDecimal price;
    private int stock;
    private boolean featured; // true = shown on the website
    private boolean active;   // false = hidden / discontinued
    private String description;
    private String imageUrl;

    public boolean isShown() { return featured && active; }

    /** BM-00096: shop code made from the id (not stored). */
    public String getSku() { return String.format("BM-%05d", id); }

    public String getAvailability() { return stock > 0 ? "Available" : "Out of Stock"; }

    public Integer getId() { return id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Brand getBrand() { return brand; }
    public Category getCategory() { return category; }
    public PartGroup getPartGroup() { return partGroup; }
    public String getFits() { return fits; }
    public String getSize() { return size; }
    public String getMeasurements() { return measurements; }
    public BigDecimal getPrice() { return price; }
    public void setPrice(BigDecimal price) { this.price = price; }
    public int getStock() { return stock; }
    public void setStock(int stock) { this.stock = stock; }
    public boolean isFeatured() { return featured; }
    public void setFeatured(boolean featured) { this.featured = featured; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
    public String getDescription() { return description; }
    public String getImageUrl() { return imageUrl; }
}
