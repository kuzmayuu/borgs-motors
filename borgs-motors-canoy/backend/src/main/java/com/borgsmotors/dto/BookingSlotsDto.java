package com.borgsmotors.dto;

import java.util.List;

/** Canoy: the time slots of one day (GET /booking/slots). message explains why there are none (closed day, bad date). */
public record BookingSlotsDto(List<Slot> slots, String message) {
    public record Slot(String time, String label, int left, boolean available) {
    }
}
