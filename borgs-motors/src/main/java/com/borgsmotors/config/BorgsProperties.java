package com.borgsmotors.config;

import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Business information and branch data for the Borgs Motors website.
 * The values live in application.yml (prefix "borgs"), so the content can be
 * edited without touching any Java or HTML code.
 */
@ConfigurationProperties(prefix = "borgs")
public record BorgsProperties(Business business, List<Branch> branches, List<Category> categories) {

    public BorgsProperties {
        branches = branches == null ? List.of() : branches;
        categories = categories == null ? List.of() : categories;
    }

    /** General business details shown on Home, About Us and the footer. */
    public record Business(String name, String fullName, String tagline, String intro,
                           String about, String phone, String facebook, String hours,
                           String city, List<String> brands, List<String> services) {
        public Business {
            brands = brands == null ? List.of() : brands;
            services = services == null ? List.of() : services;
        }
    }

    /** One physical branch. Everything except the name is optional. */
    public record Branch(String name, String address, String phone, String hours, String mapUrl) {
    }

    /** A product category tile on the Home page (links to the catalog). */
    public record Category(String name, String icon) {
    }
}
