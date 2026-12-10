package com.borgsmotors.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.borgsmotors.dto.ApiResponse;
import com.borgsmotors.service.OrderService;
import com.borgsmotors.util.RequestData;

/** Repolidon: POST /orders - the checkout. The customer only ever gets the reference number back. */
@RestController
public class OrderController {
    private final OrderService orders;

    public OrderController(OrderService orders) {
        this.orders = orders;
    }

    /** { customerName, contactNumber, items: [{ productId, quantity }] } */
    @PostMapping("/orders")
    public ResponseEntity<Object> store(@RequestBody(required = false) String body) {
        String reference = orders.placeOrder(RequestData.jsonObject(body));
        return ApiResponse.ok(Map.of("reference_number", reference), 201, null);
    }
}
