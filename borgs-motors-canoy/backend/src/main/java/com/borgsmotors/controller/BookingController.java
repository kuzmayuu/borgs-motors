package com.borgsmotors.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.borgsmotors.dto.ApiResponse;
import com.borgsmotors.service.BookingService;
import com.borgsmotors.util.Php;
import com.borgsmotors.util.RequestData;

import jakarta.servlet.http.HttpServletRequest;

/** Canoy: public service-booking endpoints. The rules live in BookingService. */
@RestController
public class BookingController {
    private final BookingService bookings;

    public BookingController(BookingService bookings) {
        this.bookings = bookings;
    }

    /** Services, branches, date range, closed days and slot times for the form. */
    @GetMapping("/booking/options")
    public ResponseEntity<Object> options() {
        return ApiResponse.ok(bookings.options());
    }

    /** ?branchId= &date=2026-12-15 */
    @GetMapping("/booking/slots")
    public ResponseEntity<Object> slots(HttpServletRequest request) {
        return ApiResponse.ok(bookings.slots(Php.id(RequestData.query(request, "branchId")), RequestData.query(request, "date")));
    }

    /** { serviceId, branchId, bookingDate, slotTime, customerName, contactNumber, motorcycle, notes? } */
    @PostMapping("/bookings")
    public ResponseEntity<Object> create(@RequestBody(required = false) String body) {
        return ApiResponse.ok(bookings.create(RequestData.jsonObject(body)), 201, null);
    }

    /** { reference, contactNumber } */
    @PostMapping("/bookings/lookup")
    public ResponseEntity<Object> lookup(@RequestBody(required = false) String body) {
        Map<String, Object> b = RequestData.jsonObject(body);
        return ApiResponse.ok(bookings.lookup(b.get("reference"), b.get("contactNumber")));
    }

    /** { reference, contactNumber } */
    @PostMapping("/bookings/cancel")
    public ResponseEntity<Object> cancel(@RequestBody(required = false) String body) {
        Map<String, Object> b = RequestData.jsonObject(body);
        return ApiResponse.ok(bookings.cancel(b.get("reference"), b.get("contactNumber")));
    }
}
