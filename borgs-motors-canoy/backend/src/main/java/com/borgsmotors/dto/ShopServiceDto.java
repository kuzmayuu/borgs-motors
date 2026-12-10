package com.borgsmotors.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

/** Canoy: one item of GET /services */
public record ShopServiceDto(Integer id, String name, String description, @JsonProperty("isMain") boolean isMain) {
}
