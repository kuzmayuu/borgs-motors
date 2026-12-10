package com.borgsmotors.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.borgsmotors.entity.Branch;

/** Canoy: reads the branches (table branches). */
public interface BranchRepository extends JpaRepository<Branch, Integer> {
    List<Branch> findAllByOrderBySortOrderAscIdAsc();
}
