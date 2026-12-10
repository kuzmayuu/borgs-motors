package com.borgsmotors.exception;

import java.util.LinkedHashMap;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.NoHandlerFoundException;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import com.borgsmotors.dto.ApiResponse;

/** Turns every error into a JSON answer (never an HTML error page). */
@RestControllerAdvice
public class ApiExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(ApiExceptionHandler.class);

    @Value("${borgs.debug:false}")
    private boolean debug;

    /** An expected "no": validation error, not found, not logged in... */
    @ExceptionHandler(ApiException.class)
    public ResponseEntity<Object> api(ApiException e) {
        return ApiResponse.fail(e.getStatus(), e.getMessage(), e.getErrors());
    }

    /** A URL that does not exist. */
    @ExceptionHandler({NoResourceFoundException.class, NoHandlerFoundException.class})
    public ResponseEntity<Object> notFound(Exception e) {
        return ResponseEntity.status(404).body(Map.of("error", "Not found"));
    }

    /** The URL exists but not with this method (e.g. DELETE /products). */
    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<Object> methodNotAllowed(Exception e) {
        return ResponseEntity.status(405).body(Map.of("error", "Method not allowed"));
    }

    /** Anything unexpected: logged on the server, short JSON for the browser. */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Object> serverError(Exception e) {
        log.error("Unexpected error", e);
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("error", "Server error");
        body.put("detail", debug ? e.getMessage() : null);
        return ResponseEntity.status(500).body(body);
    }
}
