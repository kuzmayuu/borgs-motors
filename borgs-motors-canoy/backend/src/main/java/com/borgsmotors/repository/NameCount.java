package com.borgsmotors.repository;

/** One row of "name + how many shown products" (categories and brands lists). */
public interface NameCount {
    Integer getId();
    String getName();
    Long getProductCount();
}
