package com.borgsmotors.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.borgsmotors.dto.ApiResponse;
import com.borgsmotors.service.AuthService;
import com.borgsmotors.util.RequestData;

import jakarta.servlet.http.HttpServletRequest;

/** Repolidon: POST /admin/login, POST /admin/logout, GET /admin/me */
@RestController
public class AdminAuthController {
    private final AuthService auth;

    public AdminAuthController(AuthService auth) {
        this.auth = auth;
    }

    /** { username, password } */
    @PostMapping("/admin/login")
    public ResponseEntity<Object> login(@RequestBody(required = false) String body, HttpServletRequest request) {
        return ApiResponse.ok(auth.login(RequestData.jsonObject(body), request));
    }

    @PostMapping("/admin/logout")
    public ResponseEntity<Object> logout(HttpServletRequest request) {
        auth.logout(request);
        return ApiResponse.ok(Map.of("logged_out", true));
    }

    @GetMapping("/admin/me")
    public ResponseEntity<Object> me(HttpServletRequest request) {
        return ApiResponse.ok(auth.requireAdmin(request, false));
    }
}
