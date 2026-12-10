package com.borgsmotors.dto;

import com.borgsmotors.entity.Admin;

/** Repolidon: the logged-in admin (never includes the password hash). */
public record AdminDto(Integer id, String username) {
    public static AdminDto from(Admin a) {
        return new AdminDto(a.getId(), a.getUsername());
    }
}
