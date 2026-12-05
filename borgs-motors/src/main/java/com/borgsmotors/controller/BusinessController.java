package com.borgsmotors.controller;

import java.util.Arrays;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.borgsmotors.model.Branch;
import com.borgsmotors.model.BusinessInfo;
import com.borgsmotors.model.ContactNumber;
import com.borgsmotors.repository.BranchRepository;
import com.borgsmotors.repository.BusinessInfoRepository;
import com.borgsmotors.repository.ContactNumberRepository;

/**
 * Canoy's module API: company information and branches.
 *   GET /api/business  - company info, About Us paragraphs and contact numbers
 *   GET /api/branches  - the Davao City branches
 */
@RestController
@RequestMapping("/api")
public class BusinessController {

    /** JSON shape sent to the React frontend. */
    public record BusinessResponse(String name, String fullName, String tagline, String intro,
                                   String city, String email, String facebookName, String facebookUrl,
                                   List<String> about, List<ContactNumber> contacts) {
    }

    private final BusinessInfoRepository businessRepo;
    private final ContactNumberRepository contactRepo;
    private final BranchRepository branchRepo;

    public BusinessController(BusinessInfoRepository businessRepo, ContactNumberRepository contactRepo,
                              BranchRepository branchRepo) {
        this.businessRepo = businessRepo;
        this.contactRepo = contactRepo;
        this.branchRepo = branchRepo;
    }

    @GetMapping("/business")
    public BusinessResponse business() {
        BusinessInfo b = businessRepo.findAll().stream().findFirst()
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Business info not set up"));
        List<String> paragraphs = Arrays.stream(b.getAbout().split("\\R\\R"))
                .map(String::trim).filter(p -> !p.isEmpty()).toList();
        return new BusinessResponse(b.getName(), b.getFullName(), b.getTagline(), b.getIntro(), b.getCity(),
                b.getEmail(), b.getFacebookName(), b.getFacebookUrl(), paragraphs,
                contactRepo.findAllByOrderByIdAsc());
    }

    @GetMapping("/branches")
    public List<Branch> branches() {
        return branchRepo.findAllByOrderByIdAsc();
    }
}
