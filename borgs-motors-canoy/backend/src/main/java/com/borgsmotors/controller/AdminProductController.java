package com.borgsmotors.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.borgsmotors.dto.ApiResponse;
import com.borgsmotors.service.AdminProductService;
import com.borgsmotors.service.AuthService;
import com.borgsmotors.util.Php;
import com.borgsmotors.util.RequestData;

import jakarta.servlet.http.HttpServletRequest;

/** Repolidon (admin only): GET /admin/products, PUT /admin/products/{id} */
@RestController
public class AdminProductController {
    private final AuthService auth;
    private final AdminProductService products;

    public AdminProductController(AuthService auth, AdminProductService products) {
        this.auth = auth;
        this.products = products;
    }

    /** ?search= &visibility=all|shown|hidden &page=   (20 per page) */
    @GetMapping("/admin/products")
    public ResponseEntity<Object> index(HttpServletRequest request) {
        auth.requireAdmin(request, false);
        var result = products.list(RequestData.query(request, "search"), RequestData.query(request, "visibility"),
                RequestData.query(request, "page"));
        return ApiResponse.ok(result.products(), 200, result.meta());
    }

    /** { name?, price?, stock?, shown? } */
    @PutMapping("/admin/products/{id}")
    public ResponseEntity<Object> update(@PathVariable("id") String id, @RequestBody(required = false) String body,
                                         HttpServletRequest request) {
        auth.requireAdmin(request, true);
        int productId = Php.id(id);
        products.requireProduct(productId);
        return ApiResponse.ok(products.update(productId, RequestData.jsonObject(body)));
    }
}
