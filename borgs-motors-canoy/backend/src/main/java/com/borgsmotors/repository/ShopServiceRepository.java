package com.borgsmotors.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.borgsmotors.entity.ShopService;

/** Canoy: reads the shop services (table services). Main services first. */
public interface ShopServiceRepository extends JpaRepository<ShopService, Integer> {
    @Query("select s from ShopService s order by s.main desc, s.sortOrder, s.id")
    List<ShopService> findAllInDisplayOrder();
}
