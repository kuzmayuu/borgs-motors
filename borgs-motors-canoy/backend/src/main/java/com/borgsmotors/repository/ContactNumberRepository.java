package com.borgsmotors.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.borgsmotors.entity.ContactNumber;

/** Canoy: reads the shop phone numbers (table contact_numbers). */
public interface ContactNumberRepository extends JpaRepository<ContactNumber, Integer> {
    List<ContactNumber> findAllByOrderBySortOrderAscIdAsc();
}
