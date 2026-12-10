package com.borgsmotors.exception;

import java.util.Map;

/**
 * Thrown by services and controllers to stop with an error answer, e.g.
 *   throw new ApiException(404, "Product not found.");
 * ApiExceptionHandler turns it into { "success": false, "message": ..., "error": ..., "errors"?: {...} }.
 */
public class ApiException extends RuntimeException {
    private final int status;
    private final Map<String, String> errors;

    public ApiException(int status, String message) {
        this(status, message, Map.of());
    }

    /** @param errors field => message, for forms */
    public ApiException(int status, String message, Map<String, String> errors) {
        super(message);
        this.status = status;
        this.errors = errors;
    }

    public int getStatus() { return status; }
    public Map<String, String> getErrors() { return errors; }
}
