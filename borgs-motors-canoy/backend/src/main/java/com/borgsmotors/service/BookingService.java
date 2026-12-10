package com.borgsmotors.service;

import java.security.SecureRandom;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.borgsmotors.dto.BookingDto;
import com.borgsmotors.dto.BookingOptionsDto;
import com.borgsmotors.dto.BookingSlotsDto;
import com.borgsmotors.entity.Booking;
import com.borgsmotors.entity.BookingSettings;
import com.borgsmotors.entity.Branch;
import com.borgsmotors.entity.ShopService;
import com.borgsmotors.exception.ApiException;
import com.borgsmotors.repository.BookingRepository;
import com.borgsmotors.repository.BookingSettingsRepository;
import com.borgsmotors.repository.BookingSpecifications;
import com.borgsmotors.repository.BranchRepository;
import com.borgsmotors.repository.ShopServiceRepository;
import com.borgsmotors.util.Php;

/**
 * Canoy: SERVICE BOOKING rules. Customers book a time slot at a branch; staff confirm or reschedule.
 * Enforced here (never trusted from the browser): valid fields, shop open that day, the slot exists, notice for
 * same-day bookings, branch capacity per slot (inside a transaction that locks the branch, so two customers
 * cannot take the last place), max 3 upcoming bookings per phone number, no double booking of one slot, and a
 * customer needs the reference AND the mobile number to see or cancel a booking.
 */
@Service
public class BookingService {
    public static final int LEAD_MINUTES = 60;           // same-day bookings need this much notice
    public static final int MAX_ACTIVE_PER_PHONE = 3;
    public static final int ADMIN_LIST_LIMIT = 300;

    private static final ZoneId MANILA = ZoneId.of("Asia/Manila");
    private static final DateTimeFormatter HH_MM = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter LABEL = DateTimeFormatter.ofPattern("h:mm a", Locale.ENGLISH);
    private static final String REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I: easy to read out
    private static final SecureRandom RANDOM = new SecureRandom();

    private final BookingRepository bookings;
    private final BookingSettingsRepository settingsRepo;
    private final BranchRepository branches;
    private final ShopServiceRepository shopServices;

    public BookingService(BookingRepository bookings, BookingSettingsRepository settingsRepo,
                          BranchRepository branches, ShopServiceRepository shopServices) {
        this.bookings = bookings;
        this.settingsRepo = settingsRepo;
        this.branches = branches;
        this.shopServices = shopServices;
    }

    /* ------------------------------------------------------------ customer */

    /** What the booking form needs: services, branches, date range, closed days, slot times. */
    @Transactional(readOnly = true)
    public BookingOptionsDto options() {
        BookingSettings s = settings();
        LocalDate today = today();
        return new BookingOptionsDto(
                shopServices.findAllInDisplayOrder().stream()
                        .map(x -> new BookingOptionsDto.ServiceItem(x.getId(), x.getName(), x.isMain())).toList(),
                branches.findAllByOrderBySortOrderAscIdAsc().stream()
                        .map(b -> new BookingOptionsDto.BranchItem(b.getId(), b.getArea(), b.getName(), b.getAddress())).toList(),
                today.toString(), today.plusDays(s.getMaxDaysAhead()).toString(), s.closedWeekdayList(),
                slotTimes(s).stream().map(t -> new BookingOptionsDto.TimeItem(t.format(HH_MM), t.format(LABEL))).toList());
    }

    /** The time slots of one day with the places left. */
    @Transactional(readOnly = true)
    public BookingSlotsDto slots(int branchId, String date) {
        if (!branches.existsById(branchId)) {
            throw new ApiException(404, "Branch not found.");
        }
        BookingSettings s = settings();
        String problem = dateError(date, s);
        if (problem != null) {
            return new BookingSlotsDto(List.of(), problem);
        }
        LocalDate day = LocalDate.parse(date);
        Map<LocalTime, Integer> taken = new HashMap<>();
        for (Object[] row : bookings.takenPerSlot(branchId, day)) {
            taken.put((LocalTime) row[0], ((Number) row[1]).intValue());
        }
        LocalDateTime earliest = LocalDateTime.now(MANILA).plusMinutes(LEAD_MINUTES);
        List<BookingSlotsDto.Slot> out = new ArrayList<>();
        for (LocalTime t : slotTimes(s)) {
            int left = Math.max(0, s.getCapacityPerSlot() - taken.getOrDefault(t, 0));
            boolean notTooSoon = !day.atTime(t).isBefore(earliest);
            out.add(new BookingSlotsDto.Slot(t.format(HH_MM), t.format(LABEL), left, left > 0 && notTooSoon));
        }
        return new BookingSlotsDto(out, null);
    }

    /** @param b { serviceId, branchId, bookingDate, slotTime, customerName, contactNumber, motorcycle, notes? } */
    @Transactional
    public BookingDto create(Map<String, Object> b) {
        BookingSettings s = settings();
        Map<String, String> errors = new LinkedHashMap<>();

        String name = OrderService.cleanName(b.get("customerName"));
        String e = OrderService.nameError(name);
        if (e != null) {
            errors.put("customerName", e);
        }
        String phone = normalizePhone(b.get("contactNumber"));
        if ((e = OrderService.phoneError(phone)) != null) {
            errors.put("contactNumber", e);
        }
        String bike = OrderService.cleanName(b.get("motorcycle"));
        int bikeLen = bike.codePointCount(0, bike.length());
        if (bikeLen < 2 || bikeLen > 120) {
            errors.put("motorcycle", "Enter your motorcycle brand and model, like Honda Click 125.");
        }
        String notes = b.get("notes") instanceof String n ? n.strip() : "";
        if (notes.codePointCount(0, notes.length()) > 500) {
            errors.put("notes", "Notes can be up to 500 characters.");
        }

        Branch branch = branches.findById((int) Php.toInt(b.get("branchId"))).orElse(null);
        if (branch == null) {
            errors.put("branchId", "Choose a branch.");
        }
        ShopService service = shopServices.findById((int) Php.toInt(b.get("serviceId"))).orElse(null);
        if (service == null) {
            errors.put("serviceId", "Choose a service.");
        }

        String date = b.get("bookingDate") instanceof String d ? d : "";
        String time = b.get("slotTime") instanceof String t ? t : "";
        LocalTime slot = null;
        if ((e = dateError(date, s)) != null) {
            errors.put("bookingDate", e);
        } else if ((slot = findSlot(s, time)) == null) {
            errors.put("slotTime", "Choose a time slot.");
        } else if (LocalDate.parse(date).atTime(slot).isBefore(LocalDateTime.now(MANILA).plusMinutes(LEAD_MINUTES))) {
            errors.put("slotTime", "That time is too soon. Please pick a later slot.");
        }
        if (!errors.isEmpty()) {
            throw new ApiException(422, "Please check the highlighted fields.", errors);
        }

        LocalDate day = LocalDate.parse(date);
        branches.findByIdForUpdate(branch.getId()); // lock the branch row until this transaction ends
        if (bookings.countInSlot(branch.getId(), day, slot, 0) >= s.getCapacityPerSlot()) {
            throw new ApiException(409, "Sorry, that time was just taken. Please choose another slot.",
                    Map.of("slotTime", "That slot is full."));
        }
        if (bookings.countUpcomingByPhone(phone, today()) >= MAX_ACTIVE_PER_PHONE) {
            throw new ApiException(429, "You already have " + MAX_ACTIVE_PER_PHONE
                    + " upcoming bookings. Cancel one or wait until it is done.");
        }
        if (bookings.countPhoneInSlot(phone, branch.getId(), day, slot) > 0) {
            throw new ApiException(409, "You already booked that time. Use Track Booking to see it.");
        }

        String reference;
        do {
            reference = makeReference();
        } while (bookings.existsByReference(reference));
        Booking saved = bookings.saveAndFlush(new Booking(reference, branch.getId(), branch.getName(), service.getId(),
                service.getName(), name, phone, bike, notes.isEmpty() ? null : notes, day, slot));
        return BookingDto.from(saved);
    }

    /** The customer proves it is their booking with the reference AND the mobile number. */
    @Transactional(readOnly = true)
    public BookingDto lookup(Object reference, Object phone) {
        return BookingDto.from(find(reference, phone));
    }

    @Transactional
    public BookingDto cancel(Object reference, Object phone) {
        Booking booking = find(reference, phone);
        if (!booking.isActive()) {
            throw new ApiException(409, "This booking can no longer be cancelled.");
        }
        if (booking.getBookingDate().atTime(booking.getSlotTime()).isBefore(LocalDateTime.now(MANILA))) {
            throw new ApiException(409, "This booking time has already passed.");
        }
        booking.setStatus("cancelled");
        return BookingDto.from(bookings.saveAndFlush(booking));
    }

    /* ------------------------------------------------------------ admin */

    /** Admin list. when = upcoming | past | all; the other filters can be "". */
    @Transactional(readOnly = true)
    public List<BookingDto> adminList(String when, String status, String date, String branchId, String search) {
        String w = when.isEmpty() ? "upcoming" : when;
        LocalDate day = parseDate(date);
        boolean upcoming = "upcoming".equals(w);
        Sort sort = upcoming
                ? Sort.by("bookingDate").ascending().and(Sort.by("slotTime").ascending())
                : Sort.by("bookingDate").descending().and(Sort.by("slotTime").descending());
        return bookings.findAll(
                        BookingSpecifications.filter(w, today(), status, day, Php.id(branchId), search),
                        PageRequest.of(0, ADMIN_LIST_LIMIT, sort.and(Sort.by("id"))))
                .stream().map(BookingDto::from).toList();
    }

    /** Admin edits: status, bookingDate + slotTime (reschedule), adminNote. Any of them. */
    @Transactional
    public BookingDto adminUpdate(int id, Map<String, Object> b) {
        BookingSettings s = settings();
        Booking cur = bookings.findByIdForUpdate(id).orElseThrow(() -> new ApiException(404, "Booking not found."));
        Map<String, String> errors = new LinkedHashMap<>();

        String status = cur.getStatus();
        LocalDate date = cur.getBookingDate();
        LocalTime time = cur.getSlotTime();
        String note = cur.getAdminNote();

        if (b.containsKey("status")) {
            if (b.get("status") instanceof String st && Booking.STATUSES.contains(st)) {
                status = st;
            } else {
                errors.put("status", "Status must be one of: " + String.join(", ", Booking.STATUSES) + ".");
            }
        }
        boolean wantsMove = b.containsKey("bookingDate") || b.containsKey("slotTime");
        if (wantsMove) {
            String newDate = b.containsKey("bookingDate") ? Php.str(b.get("bookingDate")) : date.toString();
            String newTime = b.containsKey("slotTime") ? Php.str(b.get("slotTime")) : time.format(HH_MM);
            if (!newDate.equals(date.toString()) || !newTime.equals(time.format(HH_MM))) {
                // staff may reschedule to any open day and slot (the customer notice rule does not apply)
                String e = dateError(newDate, s);
                LocalTime slot = e == null ? findSlot(s, newTime) : null;
                if (e != null) {
                    errors.put("bookingDate", e);
                } else if (slot == null) {
                    errors.put("slotTime", "Choose a valid time slot.");
                } else {
                    date = LocalDate.parse(newDate);
                    time = slot;
                }
            }
        }
        if (b.containsKey("adminNote")) {
            String n = b.get("adminNote") instanceof String x ? x.strip() : "";
            if (n.codePointCount(0, n.length()) > 300) {
                errors.put("adminNote", "The note can be up to 300 characters.");
            } else {
                note = n.isEmpty() ? null : n;
            }
        }

        boolean moved = !date.equals(cur.getBookingDate()) || !time.equals(cur.getSlotTime());
        // a booking that takes a place (again) must fit in the slot's capacity
        if (errors.isEmpty() && Booking.ACTIVE.contains(status) && (moved || !cur.isActive())) {
            branches.findByIdForUpdate(cur.getBranchId());
            if (bookings.countInSlot(cur.getBranchId(), date, time, id) >= s.getCapacityPerSlot()) {
                errors.put("slotTime", "That slot is already full.");
            }
        }
        if (!errors.isEmpty()) {
            throw new ApiException(422, "Please check the highlighted fields.", errors);
        }
        cur.setStatus(status);
        cur.setBookingDate(date);
        cur.setSlotTime(time);
        cur.setAdminNote(note);
        return BookingDto.from(bookings.saveAndFlush(cur));
    }

    /* ------------------------------------------------------------ helpers */

    private Booking find(Object reference, Object phone) {
        String ref = reference instanceof String r ? r.strip().toUpperCase(Locale.ROOT) : "";
        return bookings.findByReferenceAndContactNumber(ref, normalizePhone(phone))
                .orElseThrow(() -> new ApiException(404, "We could not find a booking with that reference and mobile number."));
    }

    private BookingSettings settings() {
        return settingsRepo.findById(1).orElseThrow(() ->
                new ApiException(503, "Booking is not set up yet. Import backend/database/canoy_bookings.sql"));
    }

    /** Slot start times between opening and closing time. */
    private static List<LocalTime> slotTimes(BookingSettings s) {
        List<LocalTime> out = new ArrayList<>();
        int end = s.getCloseTime().getHour() * 60 + s.getCloseTime().getMinute();
        for (int t = s.getOpenTime().getHour() * 60 + s.getOpenTime().getMinute();
             t + s.getSlotMinutes() <= end; t += s.getSlotMinutes()) {
            out.add(LocalTime.of(t / 60, t % 60));
        }
        return out;
    }

    /** The slot with this "HH:mm" text, or null when the shop has no such slot. */
    private static LocalTime findSlot(BookingSettings s, String hhmm) {
        return slotTimes(s).stream().filter(t -> t.format(HH_MM).equals(hhmm)).findFirst().orElse(null);
    }

    /** null when the date can be booked, otherwise a message for the customer. */
    private String dateError(String date, BookingSettings s) {
        LocalDate d = parseDate(date);
        if (d == null) {
            return "Choose a valid date.";
        }
        LocalDate today = today();
        if (d.isBefore(today)) {
            return "Choose today or a later date.";
        }
        if (d.isAfter(today.plusDays(s.getMaxDaysAhead()))) {
            return "You can book up to " + s.getMaxDaysAhead() + " days ahead.";
        }
        if (s.closedWeekdayList().contains(d.getDayOfWeek().getValue() % 7)) { // Monday = 1 ... Sunday = 7 -> 0
            return "The shop is closed on that day. Please pick another date.";
        }
        return null;
    }

    private static LocalDate parseDate(String date) {
        try {
            return LocalDate.parse(date);
        } catch (DateTimeException e) {
            return null;
        }
    }

    private static LocalDate today() {
        return LocalDate.now(MANILA);
    }

    /** 09171234567 or +639171234567 -> 09171234567, so the same number always matches. */
    private static String normalizePhone(Object v) {
        String p = OrderService.cleanPhone(v);
        return p.startsWith("+639") ? "0" + p.substring(3) : p;
    }

    /** SV-K7P4TX */
    public static String makeReference() {
        StringBuilder code = new StringBuilder("SV-");
        for (int i = 0; i < 6; i++) {
            code.append(REF_ALPHABET.charAt(RANDOM.nextInt(REF_ALPHABET.length())));
        }
        return code.toString();
    }
}
