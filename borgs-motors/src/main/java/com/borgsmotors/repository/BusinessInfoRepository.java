package com.borgsmotors.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.borgsmotors.model.BusinessInfo;

public interface BusinessInfoRepository extends JpaRepository<BusinessInfo, Long> {
}
