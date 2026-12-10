package com.borgsmotors.service;

import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import com.borgsmotors.dto.BranchDto;
import com.borgsmotors.dto.BusinessDto;
import com.borgsmotors.dto.ShopServiceDto;
import com.borgsmotors.entity.BusinessInfo;
import com.borgsmotors.repository.BranchRepository;
import com.borgsmotors.repository.BusinessInfoRepository;
import com.borgsmotors.repository.ContactNumberRepository;
import com.borgsmotors.repository.ShopServiceRepository;

/** Canoy: company profile, branches and shop services. */
@Service
public class BusinessService {
    private final BusinessInfoRepository info;
    private final ContactNumberRepository contacts;
    private final BranchRepository branches;
    private final ShopServiceRepository shopServices;
    private final JdbcTemplate jdbc;

    public BusinessService(BusinessInfoRepository info, ContactNumberRepository contacts, BranchRepository branches,
                           ShopServiceRepository shopServices, JdbcTemplate jdbc) {
        this.info = info;
        this.contacts = contacts;
        this.branches = branches;
        this.shopServices = shopServices;
        this.jdbc = jdbc;
    }

    /** Quick check that the database answers (GET /health). */
    public void ping() {
        jdbc.queryForObject("SELECT 1", Integer.class);
    }

    /** The company profile with its contact numbers, or empty if borgs_db.sql was not imported. */
    public Optional<BusinessDto> profile() {
        return info.findFirstByOrderByIdAsc().map(b -> new BusinessDto(
                b.getName(), b.getFullName(), b.getTagline(), b.getIntro(), b.getCity(), b.getEmail(),
                b.getFacebookName(), b.getFacebookUrl(), aboutParagraphs(b),
                contacts.findAllByOrderBySortOrderAscIdAsc().stream()
                        .map(c -> new BusinessDto.ContactDto(c.getId(), c.getNumber(), c.getCarrier())).toList()));
    }

    public List<BranchDto> branches() {
        return branches.findAllByOrderBySortOrderAscIdAsc().stream()
                .map(b -> new BranchDto(b.getId(), b.getArea(), b.getName(), b.getAddress(), b.getMapUrl(), b.getHours()))
                .toList();
    }

    public List<ShopServiceDto> shopServices() {
        return shopServices.findAllInDisplayOrder().stream()
                .map(s -> new ShopServiceDto(s.getId(), s.getName(), s.getDescription(), s.isMain())).toList();
    }

    /** About Us paragraphs: they are separated by a blank line in the database. */
    private static List<String> aboutParagraphs(BusinessInfo b) {
        String about = b.getAbout() == null ? "" : b.getAbout();
        return Arrays.stream(about.split("\\R{2,}")).map(String::strip).filter(p -> !p.isEmpty()).toList();
    }
}
