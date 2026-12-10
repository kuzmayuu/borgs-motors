package com.borgsmotors.util;

import java.util.Map;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import jakarta.servlet.http.HttpServletRequest;

/** Reads what the browser sent: query string values and the JSON body. */
public final class RequestData {
    private static final ObjectMapper JSON = new ObjectMapper();

    private RequestData() {
    }

    /** A query string value as trimmed text ('' when missing). If sent twice, the last one counts. */
    public static String query(HttpServletRequest request, String key) {
        String[] values = request.getParameterValues(key);
        return values == null || values.length == 0 ? "" : values[values.length - 1].trim();
    }

    /** The JSON body decoded (Map, List, String, Number, Boolean), or null when it is not valid JSON. */
    public static Object json(String body) {
        if (body == null || body.isBlank()) {
            return null;
        }
        try {
            return JSON.readValue(body, Object.class);
        } catch (JsonProcessingException e) {
            return null;
        }
    }

    /** The JSON body as an object; stops with 400 when there is none. */
    @SuppressWarnings("unchecked")
    public static Map<String, Object> jsonObject(String body) {
        Object d = json(body);
        if (d instanceof Map<?, ?> m) {
            return (Map<String, Object>) m;
        }
        if (d instanceof java.util.List<?>) {
            return Map.of(); // a JSON list has none of the expected fields
        }
        throw new com.borgsmotors.exception.ApiException(400, "Send a JSON body.");
    }

    public static boolean isJson(HttpServletRequest request) {
        String type = request.getContentType();
        return type != null && type.toLowerCase(java.util.Locale.ROOT).startsWith("application/json");
    }
}
