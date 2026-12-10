package com.borgsmotors.dto;

import java.time.format.DateTimeFormatter;
import java.util.Locale;

import com.borgsmotors.entity.Booking;

/** Canoy: one booking as sent to the React pages. */
public record BookingDto(Integer id, String reference, String status, Integer branchId, String branch,
                         Integer serviceId, String service, String customerName, String contactNumber,
                         String motorcycle, String notes, String date, String time, String timeLabel,
                         String adminNote, String createdAt) {
    private static final DateTimeFormatter HH_MM = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter LABEL = DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH);
    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    public static BookingDto from(Booking b) {
        return new BookingDto(b.getId(), b.getReference(), b.getStatus(), b.getBranchId(), b.getBranchName(),
                b.getServiceId(), b.getServiceName(), b.getCustomerName(), b.getContactNumber(), b.getMotorcycle(),
                b.getNotes(), b.getBookingDate().toString(), b.getSlotTime().format(HH_MM), b.getSlotTime().format(LABEL),
                b.getAdminNote(), b.getCreatedAt() == null ? null : b.getCreatedAt().format(STAMP));
    }
}
