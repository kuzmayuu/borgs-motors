package com.borgsmotors.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.borgsmotors.dto.ApiResponse;
import com.borgsmotors.service.CatalogService;
import com.borgsmotors.util.RequestData;

/** Go: POST /cart/validate - fresh price and stock for every cart line before checkout. */
@RestController
public class CartController {
    private final CatalogService catalog;

    public CartController(CatalogService catalog) {
        this.catalog = catalog;
    }

    @PostMapping("/cart/validate")
    public ResponseEntity<Object> validate(@RequestBody(required = false) String body) {
        return ApiResponse.ok(Map.of("items", catalog.validateCart(RequestData.json(body))));
    }
}
