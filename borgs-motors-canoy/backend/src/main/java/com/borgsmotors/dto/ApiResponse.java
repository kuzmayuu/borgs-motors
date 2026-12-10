package com.borgsmotors.dto;

import java.util.LinkedHashMap;
import java.util.Map;

import org.springframework.http.ResponseEntity;

/** The { success, data, meta } answer format used by the products, cart, orders and admin APIs. */
public final class ApiResponse {
    private ApiResponse() {
    }

    public static ResponseEntity<Object> ok(Object data) {
        return ok(data, 200, null);
    }

    public static ResponseEntity<Object> ok(Object data, int status, PageMeta meta) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("success", true);
        out.put("data", data);
        if (meta != null) {
            out.put("meta", meta);
        }
        return ResponseEntity.status(status).body(out);
    }

    public static ResponseEntity<Object> fail(int status, String message, Map<String, String> errors) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("success", false);
        out.put("message", message);
        out.put("error", message);
        if (errors != null && !errors.isEmpty()) {
            out.put("errors", errors);
        }
        return ResponseEntity.status(status).body(out);
    }
}
