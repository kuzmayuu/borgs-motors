package com.borgsmotors.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.borgsmotors.dto.ApiResponse;
import com.borgsmotors.service.AuthService;
import com.borgsmotors.service.OrderService;
import com.borgsmotors.util.Php;
import com.borgsmotors.util.RequestData;

import jakarta.servlet.http.HttpServletRequest;

/** Repolidon (admin only): GET /admin/orders, GET /admin/orders/{id}, PUT /admin/orders/{id} */
@RestController
public class AdminOrderController {
    private final AuthService auth;
    private final OrderService orders;

    public AdminOrderController(AuthService auth, OrderService orders) {
        this.auth = auth;
        this.orders = orders;
    }

    /** ?status= &search= */
    @GetMapping("/admin/orders")
    public ResponseEntity<Object> index(HttpServletRequest request) {
        auth.requireAdmin(request, false);
        return ApiResponse.ok(orders.list(RequestData.query(request, "status"), RequestData.query(request, "search")));
    }

    @GetMapping("/admin/orders/{id}")
    public ResponseEntity<Object> show(@PathVariable("id") String id, HttpServletRequest request) {
        auth.requireAdmin(request, false);
        return ApiResponse.ok(orders.requireOrder(Php.id(id)));
    }

    /** { status?, customer_name?, contact_number? } */
    @PutMapping("/admin/orders/{id}")
    public ResponseEntity<Object> update(@PathVariable("id") String id, @RequestBody(required = false) String body,
                                         HttpServletRequest request) {
        auth.requireAdmin(request, true);
        int orderId = Php.id(id);
        orders.requireOrder(orderId);
        return ApiResponse.ok(orders.update(orderId, RequestData.jsonObject(body)));
    }
}
