package com.borgsmotors.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.borgsmotors.entity.Branch;

import jakarta.persistence.LockModeType;

/** Canoy: reads the branches (table branches). */
public interface BranchRepository extends JpaRepository<Branch, Integer> {
    List<Branch> findAllByOrderBySortOrderAscIdAsc();

    /** Locks the branch row until the transaction ends, so two customers cannot take the last place of a slot together. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select b from Branch b where b.id = :id")
    Optional<Branch> findByIdForUpdate(@Param("id") int id);
}
