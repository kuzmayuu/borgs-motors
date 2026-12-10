package com.borgsmotors.dto;

import java.util.List;

/** Canoy: GET /business */
public record BusinessDto(String name, String fullName, String tagline, String intro, String city, String email,
                          String facebookName, String facebookUrl, List<String> about, List<ContactDto> contacts) {

    public record ContactDto(Integer id, String number, String carrier) {
    }
}
