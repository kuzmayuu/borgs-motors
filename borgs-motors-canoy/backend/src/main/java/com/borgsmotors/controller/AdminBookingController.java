package com.borgsmotors.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.borgsmotors.dto.ApiResponse;
import com.borgsmotors.service.AuthService;
import com.borgsmotors.service.BookingService;
import com.borgsmotors.util.Php;
import com.borgsmotors.util.RequestData;

import jakarta.servlet.http.HttpServletRequest;

/** Canoy (admin only, uses Repolidon's login): GET /admin/bookings, PUT /admin/bookings/{id} */
@RestController
public class AdminBookingController {
    private final AuthService auth;
    private final BookingService bookings;

    public AdminBookingController(AuthService auth, BookingService bookings) {
        this.auth = auth;
        this.bookings = bookings;
    }

    /** ?when=upcoming|past|all &status= &date= &branchId= &search= */
    @GetMapping("/admin/bookings")
    public ResponseEntity<Object> index(HttpServletRequest request) {
        auth.requireAdmin(request, false);
        return ApiResponse.ok(bookings.adminList(RequestData.query(request, "when"), RequestData.query(request, "status"),
                RequestData.query(request, "date"), RequestData.query(request, "branchId"), RequestData.query(request, "search")));
    }

    /** { status?, bookingDate?, slotTime?, adminNote? } */
    @PutMapping("/admin/bookings/{id}")
    public ResponseEntity<Object> update(@PathVariable("id") String id, @RequestBody(required = false) String body,
                                         HttpServletRequest request) {
        auth.requireAdmin(request, true);
        return ApiResponse.ok(bookings.adminUpdate(Php.id(id), RequestData.jsonObject(body)));
    }
}
