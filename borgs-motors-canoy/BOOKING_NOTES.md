# Canoy feature: Service Booking (Spring Boot + React)

Customers book a repair / reconditioning / overhaul slot at a branch; staff confirm or reschedule in the admin area.

## Setup
1. phpMyAdmin -> Import -> `backend/database/canoy_bookings.sql` (after borgs_db.sql and canoy_services.sql).
2. Copy these files into the project (new files + the few changed ones listed below), then restart the Spring Boot backend and `npm run dev`.
3. Shop rules live in table `booking_settings` (edit in phpMyAdmin, no code change): opening/closing time, slot length, motorcycles per slot,
   closed weekdays, days ahead. Defaults are guesses: 8:00-17:00, 60-minute slots, 2 motorcycles per slot, closed Sundays, 30 days. TODO: confirm with the client.

## Pages
- `/book` book a service (also `/book?service=ID`)
- `/book/track` check or cancel a booking (reference number + mobile number)
- `/admin/bookings` admin list: filter, confirm, reschedule, add a note (uses the existing admin login)

## API (http://localhost:8080/borgs-api)
Public: GET /booking/options, GET /booking/slots?branchId=&date=, POST /bookings, POST /bookings/lookup, POST /bookings/cancel
Admin: GET /admin/bookings, PUT /admin/bookings/{id}

## Where the code is (backend, package com.borgsmotors)
controller/BookingController, AdminBookingController -> service/BookingService (all the rules)
-> repository/BookingRepository, BookingSettingsRepository, BookingSpecifications, BranchRepository (lock) -> entity/Booking, BookingSettings
dto/BookingDto, BookingOptionsDto, BookingSlotsDto

## Rules enforced on the server
valid name / PH mobile number / motorcycle, shop open that day, existing slot, 60 min notice for same-day bookings,
capacity per slot (checked in a transaction that locks the branch row, so two customers cannot take the last place),
max 3 upcoming bookings per phone number, no duplicate slot per phone, reference + mobile number needed to see or cancel a booking.

## Changed existing files (only small additions)
frontend: App.jsx (3 routes), components/Layout.jsx (2 footer links), pages/Home.jsx and pages/Services.jsx (Book buttons),
pages/admin/AdminLayout.jsx (Bookings tab). backend: repository/BranchRepository.java (one lock query).
