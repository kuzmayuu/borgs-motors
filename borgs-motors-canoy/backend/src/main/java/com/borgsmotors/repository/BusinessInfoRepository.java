package com.borgsmotors.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.borgsmotors.entity.BusinessInfo;

/** Canoy: reads the company profile (table business_info). */
public interface BusinessInfoRepository extends JpaRepository<BusinessInfo, Integer> {
    Optional<BusinessInfo> findFirstByOrderByIdAsc();
}
