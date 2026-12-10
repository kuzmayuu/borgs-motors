package com.borgsmotors.dto;

import java.math.BigDecimal;

import com.borgsmotors.entity.Product;
import com.fasterxml.jackson.annotation.JsonProperty;

/** Go: what customers see for one product (Products page, product details, cart). */
public record ProductDto(Integer id, String sku, String name, String brand, String category, String size,
                         String measurements, BigDecimal price, int stock, String availability, String description,
                         @JsonProperty("image_url") String imageUrl) {

    public static ProductDto from(Product p) {
        return new ProductDto(p.getId(), p.getSku(), p.getName(), p.getBrand().getName(), p.getCategory().getName(),
                p.getSize(), p.getMeasurements(), p.getPrice(), p.getStock(), p.getAvailability(),
                p.getDescription(), p.getImageUrl());
    }
}
