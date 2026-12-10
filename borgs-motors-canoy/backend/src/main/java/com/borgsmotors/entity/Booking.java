package com.borgsmotors.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

import jakarta.persistence.*;

/** Canoy: one service booking (table service_bookings). */
@Entity
@Table(name = "service_bookings")
public class Booking {
    public static final List<String> STATUSES = List.of("pending", "confirmed", "completed", "cancelled");
    /** Only these statuses hold a place in a time slot. */
    public static final List<String> ACTIVE = List.of("pending", "confirmed");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;
    private String reference;
    private Integer branchId;
    private String branchName;   // a copy, so the booking still reads well if the branch list is re-imported
    private Integer serviceId;
    private String serviceName;
    private String customerName;
    private String contactNumber;
    private String motorcycle;
    private String notes;
    private LocalDate bookingDate;
    private LocalTime slotTime;
    private String status = "pending";
    private String adminNote;
    @Column(insertable = false, updatable = false) // set by the database (DEFAULT CURRENT_TIMESTAMP)
    private LocalDateTime createdAt;

    protected Booking() {
    }

    public Booking(String reference, Integer branchId, String branchName, Integer serviceId, String serviceName,
                   String customerName, String contactNumber, String motorcycle, String notes,
                   LocalDate bookingDate, LocalTime slotTime) {
        this.reference = reference;
        this.branchId = branchId;
        this.branchName = branchName;
        this.serviceId = serviceId;
        this.serviceName = serviceName;
        this.customerName = customerName;
        this.contactNumber = contactNumber;
        this.motorcycle = motorcycle;
        this.notes = notes;
        this.bookingDate = bookingDate;
        this.slotTime = slotTime;
    }

    public boolean isActive() {
        return ACTIVE.contains(status);
    }

    public Integer getId() { return id; }
    public String getReference() { return reference; }
    public Integer getBranchId() { return branchId; }
    public String getBranchName() { return branchName; }
    public Integer getServiceId() { return serviceId; }
    public String getServiceName() { return serviceName; }
    public String getCustomerName() { return customerName; }
    public String getContactNumber() { return contactNumber; }
    public String getMotorcycle() { return motorcycle; }
    public String getNotes() { return notes; }
    public LocalDate getBookingDate() { return bookingDate; }
    public LocalTime getSlotTime() { return slotTime; }
    public String getStatus() { return status; }
    public String getAdminNote() { return adminNote; }
    public LocalDateTime getCreatedAt() { return createdAt; }

    public void setStatus(String status) { this.status = status; }
    public void setBookingDate(LocalDate bookingDate) { this.bookingDate = bookingDate; }
    public void setSlotTime(LocalTime slotTime) { this.slotTime = slotTime; }
    public void setAdminNote(String adminNote) { this.adminNote = adminNote; }
}
