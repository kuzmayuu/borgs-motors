package com.borgsmotors.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.borgsmotors.entity.Admin;

/** Repolidon: admin accounts (table admins). */
public interface AdminRepository extends JpaRepository<Admin, Integer> {
    Optional<Admin> findByUsername(String username);
}
