package com.borgsmotors.dto;

import com.borgsmotors.repository.NameCount;
import com.borgsmotors.util.Php;
import com.fasterxml.jackson.annotation.JsonProperty;

/** Go: a category or brand with how many shown products it has (GET /categories, /brands). */
public record NameCountDto(Integer id, String name, String slug, @JsonProperty("product_count") int productCount) {

    public static NameCountDto from(NameCount r) {
        return new NameCountDto(r.getId(), r.getName(), Php.slug(r.getName()), r.getProductCount().intValue());
    }
}
