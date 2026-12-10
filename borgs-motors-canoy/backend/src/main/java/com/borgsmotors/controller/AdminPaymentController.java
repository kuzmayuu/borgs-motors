package com.borgsmotors.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.borgsmotors.dto.ApiResponse;
import com.borgsmotors.service.AuthService;
import com.borgsmotors.service.PaymentService;
import com.borgsmotors.util.Php;
import com.borgsmotors.util.RequestData;

import jakarta.servlet.http.HttpServletRequest;

/** Repolidon (admin only): POST /admin/orders/{id}/payment, GET /admin/orders/{id}/receipt, GET /admin/receipts/{code} */
@RestController
public class AdminPaymentController {
    private final AuthService auth;
    private final PaymentService payments;

    public AdminPaymentController(AuthService auth, PaymentService payments) {
        this.auth = auth;
        this.payments = payments;
    }

    /** { method: 'cash'|'ewallet', amount_tendered?, reference_no? } -> the receipt */
    @PostMapping("/admin/orders/{id}/payment")
    public ResponseEntity<Object> store(@PathVariable("id") String id, @RequestBody(required = false) String body,
                                        HttpServletRequest request) {
        auth.requireAdmin(request, true);
        int orderId = Php.id(id);
        var json = RequestData.jsonObject(body);
        return ApiResponse.ok(payments.pay(orderId, json), 201, null);
    }

    @GetMapping("/admin/orders/{id}/receipt")
    public ResponseEntity<Object> receiptForOrder(@PathVariable("id") String id, HttpServletRequest request) {
        auth.requireAdmin(request, false);
        return ApiResponse.ok(payments.receiptForOrder(Php.id(id)));
    }

    /** A receipt by its transaction code (TXN-YYYYMMDD-####). */
    @GetMapping("/admin/receipts/{code}")
    public ResponseEntity<Object> receipt(@PathVariable("code") String code, HttpServletRequest request) {
        auth.requireAdmin(request, false);
        return ApiResponse.ok(payments.receiptByCode(code));
    }
}
