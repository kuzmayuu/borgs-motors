package com.borgsmotors.repository;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.borgsmotors.entity.Booking;

import jakarta.persistence.LockModeType;

/** Canoy: saves and reads service bookings (table service_bookings). */
public interface BookingRepository extends JpaRepository<Booking, Integer>, JpaSpecificationExecutor<Booking> {
    boolean existsByReference(String reference);

    Optional<Booking> findByReferenceAndContactNumber(String reference, String contactNumber);

    /** Locks the booking row until the transaction ends (SELECT ... FOR UPDATE). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Booking b where b.id = :id")
    Optional<Booking> findByIdForUpdate(@Param("id") int id);

    /** Places taken per slot on a day: rows of [slotTime, count]. */
    @Query("select b.slotTime, count(b) from Booking b "
            + "where b.branchId = :branch and b.bookingDate = :date and b.status in ('pending','confirmed') "
            + "group by b.slotTime")
    List<Object[]> takenPerSlot(@Param("branch") int branch, @Param("date") LocalDate date);

    /** Active bookings in one slot, not counting booking :excludeId. */
    @Query("select count(b) from Booking b "
            + "where b.branchId = :branch and b.bookingDate = :date and b.slotTime = :time "
            + "and b.status in ('pending','confirmed') and b.id <> :excludeId")
    long countInSlot(@Param("branch") int branch, @Param("date") LocalDate date, @Param("time") LocalTime time,
                     @Param("excludeId") int excludeId);

    /** Upcoming active bookings of one phone number. */
    @Query("select count(b) from Booking b "
            + "where b.contactNumber = :phone and b.status in ('pending','confirmed') and b.bookingDate >= :today")
    long countUpcomingByPhone(@Param("phone") String phone, @Param("today") LocalDate today);

    /** Does this phone number already have an active booking in exactly this slot? */
    @Query("select count(b) from Booking b "
            + "where b.contactNumber = :phone and b.branchId = :branch and b.bookingDate = :date "
            + "and b.slotTime = :time and b.status in ('pending','confirmed')")
    long countPhoneInSlot(@Param("phone") String phone, @Param("branch") int branch,
                          @Param("date") LocalDate date, @Param("time") LocalTime time);
}
