package com.borgsmotors.controller;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import com.borgsmotors.dto.BranchDto;
import com.borgsmotors.dto.ShopServiceDto;
import com.borgsmotors.service.BusinessService;

/** Canoy: GET /health, /business, /branches, /services */
@RestController
public class BusinessController {
    private final BusinessService business;

    public BusinessController(BusinessService business) {
        this.business = business;
    }

    /** Quick check that the API and database are reachable. */
    @GetMapping("/health")
    public Map<String, String> health() {
        business.ping();
        return Map.of("status", "ok");
    }

    /** Company info, About Us paragraphs and contact numbers. */
    @GetMapping("/business")
    public ResponseEntity<Object> profile() {
        return business.profile().<ResponseEntity<Object>>map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.status(404)
                        .body(Map.of("error", "Business info not set up. Import backend/database/borgs_db.sql")));
    }

    /** The Davao City branches. */
    @GetMapping("/branches")
    public List<BranchDto> branches() {
        return business.branches();
    }

    /** Repairs, reconditioning, overhaul (isMain = true) plus typical jobs (isMain = false). */
    @GetMapping("/services")
    public List<ShopServiceDto> shopServices() {
        return business.shopServices();
    }
}
