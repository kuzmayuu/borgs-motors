package com.borgsmotors.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.borgsmotors.dto.ApiResponse;
import com.borgsmotors.service.AuthService;
import com.borgsmotors.service.StockService;
import com.borgsmotors.util.Php;
import com.borgsmotors.util.RequestData;

import jakarta.servlet.http.HttpServletRequest;

/** Repolidon (admin only): GET /admin/stock, GET /admin/stock/alerts, PUT /admin/stock/alerts/{id}/resolve, PUT /admin/stock/{id}/threshold */
@RestController
public class AdminStockController {
    private final AuthService auth;
    private final StockService stock;

    public AdminStockController(AuthService auth, StockService stock) {
        this.auth = auth;
        this.stock = stock;
    }

    /** ?search= &filter=all|low &page=   (20 per page) */
    @GetMapping("/admin/stock")
    public ResponseEntity<Object> inventory(HttpServletRequest request) {
        auth.requireAdmin(request, false);
        var r = stock.inventory(RequestData.query(request, "search"), RequestData.query(request, "filter"),
                RequestData.query(request, "page"));
        return ApiResponse.ok(r.items(), 200, r.meta());
    }

    @GetMapping("/admin/stock/alerts")
    public ResponseEntity<Object> alerts(HttpServletRequest request) {
        auth.requireAdmin(request, false);
        return ApiResponse.ok(stock.openAlerts());
    }

    @PutMapping("/admin/stock/alerts/{id}/resolve")
    public ResponseEntity<Object> resolve(@PathVariable("id") String id, HttpServletRequest request) {
        auth.requireAdmin(request, true);
        stock.resolveAlert(Php.id(id));
        return ApiResponse.ok(Map.of("resolved", true));
    }

    /** { low_stock_threshold } */
    @PutMapping("/admin/stock/{id}/threshold")
    public ResponseEntity<Object> threshold(@PathVariable("id") String id, @RequestBody(required = false) String body,
                                            HttpServletRequest request) {
        auth.requireAdmin(request, true);
        int productId = Php.id(id);
        return ApiResponse.ok(stock.setThreshold(productId, RequestData.jsonObject(body)));
    }
}
