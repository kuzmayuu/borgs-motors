package com.borgsmotors.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.borgsmotors.entity.BookingSettings;

/** Canoy: reads the booking rules (table booking_settings, row id 1). */
public interface BookingSettingsRepository extends JpaRepository<BookingSettings, Integer> {
}
