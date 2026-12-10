package com.borgsmotors.controller;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import com.borgsmotors.dto.ApiResponse;
import com.borgsmotors.exception.ApiException;
import com.borgsmotors.service.CatalogService;
import com.borgsmotors.util.Php;
import com.borgsmotors.util.RequestData;

import jakarta.servlet.http.HttpServletRequest;

/** Go: GET /products, /products/{id}, /featured, /categories, /brands */
@RestController
public class ProductController {
    private static final List<String> FILTERS =
            List.of("search", "category", "brand", "availability", "min_price", "max_price", "sort", "page");

    private final CatalogService catalog;

    public ProductController(CatalogService catalog) {
        this.catalog = catalog;
    }

    /** ?search= &category= &brand= &availability= &min_price= &max_price= &sort= &page=   (12 per page) */
    @GetMapping("/products")
    public ResponseEntity<Object> index(HttpServletRequest request) {
        Map<String, String> q = new LinkedHashMap<>();
        for (String k : FILTERS) {
            q.put(k, RequestData.query(request, k));
        }
        var result = catalog.search(q);
        return ApiResponse.ok(result.products(), 200, result.meta());
    }

    /** One product plus up to 4 related products. */
    @GetMapping("/products/{id}")
    public ResponseEntity<Object> show(@PathVariable("id") String id) {
        var found = catalog.productWithRelated(Php.id(id))
                .orElseThrow(() -> new ApiException(404, "Product not found."));
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("product", found.product());
        data.put("related", found.related());
        return ApiResponse.ok(data);
    }

    /** A few in-stock products for the Home page. */
    @GetMapping("/featured")
    public ResponseEntity<Object> featured() {
        return ApiResponse.ok(catalog.featured());
    }

    /** With how many shown products each category has. */
    @GetMapping("/categories")
    public ResponseEntity<Object> categories() {
        return ApiResponse.ok(catalog.categories());
    }

    /** With how many shown products each brand has. */
    @GetMapping("/brands")
    public ResponseEntity<Object> brands() {
        return ApiResponse.ok(catalog.brands());
    }
}
