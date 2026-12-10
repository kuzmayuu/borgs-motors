package com.borgsmotors.dto;

import java.util.List;

import com.fasterxml.jackson.annotation.JsonProperty;

/** Canoy: what the booking form needs (GET /booking/options). */
public record BookingOptionsDto(List<ServiceItem> services, List<BranchItem> branches, String minDate, String maxDate,
                                List<Integer> closedWeekdays, List<TimeItem> slotTimes) {
    public record ServiceItem(Integer id, String name, @JsonProperty("isMain") boolean isMain) {
    }

    public record BranchItem(Integer id, String area, String name, String address) {
    }

    public record TimeItem(String time, String label) {
    }
}
