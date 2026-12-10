package com.borgsmotors.entity;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.*;

/** Canoy: the shop's booking rules, one row (id 1) in table booking_settings. Edit it in phpMyAdmin. */
@Entity
@Table(name = "booking_settings")
public class BookingSettings {
    @Id
    private Integer id;
    private LocalTime openTime;
    private LocalTime closeTime;
    private int slotMinutes;
    private int capacityPerSlot;   // motorcycles a branch takes per slot
    private String closedWeekdays; // 0 = Sunday ... 6 = Saturday, comma separated
    private int maxDaysAhead;

    public LocalTime getOpenTime() { return openTime; }
    public LocalTime getCloseTime() { return closeTime; }
    public int getSlotMinutes() { return Math.max(15, slotMinutes); }
    public int getCapacityPerSlot() { return Math.max(1, capacityPerSlot); }
    public int getMaxDaysAhead() { return Math.max(1, maxDaysAhead); }

    /** Closed weekdays as numbers: "0,6" -> [0, 6]. */
    public List<Integer> closedWeekdayList() {
        List<Integer> out = new ArrayList<>();
        for (String part : (closedWeekdays == null ? "" : closedWeekdays).split(",")) {
            if (!part.isBlank()) {
                out.add(Integer.parseInt(part.strip()));
            }
        }
        return out;
    }
}
