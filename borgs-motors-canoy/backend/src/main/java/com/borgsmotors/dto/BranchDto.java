package com.borgsmotors.dto;

/** Canoy: one item of GET /branches */
public record BranchDto(Integer id, String area, String name, String address, String mapUrl, String hours) {
}
