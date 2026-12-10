package com.borgsmotors.dto;

import java.math.BigDecimal;

import com.borgsmotors.entity.Product;

/** Repolidon: one row of the admin Products page. */
public record AdminProductDto(Integer id, String name, String brand, String category, String size,
                              BigDecimal price, int stock, boolean shown) {

    public static AdminProductDto from(Product p) {
        return new AdminProductDto(p.getId(), p.getName(), p.getBrand().getName(), p.getCategory().getName(),
                p.getSize(), p.getPrice(), p.getStock(), p.isShown());
    }
}
