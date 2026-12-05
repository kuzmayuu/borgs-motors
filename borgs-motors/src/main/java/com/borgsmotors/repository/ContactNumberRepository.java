package com.borgsmotors.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.borgsmotors.model.ContactNumber;

public interface ContactNumberRepository extends JpaRepository<ContactNumber, Long> {
    List<ContactNumber> findAllByOrderByIdAsc();
}
