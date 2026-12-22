package com.callcenter.analytics.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.callcenter.analytics.entity.CallQueue;

public interface CallQueueRepository extends JpaRepository<CallQueue, Long> {
    List<CallQueue> findByActiveTrueOrderByNameAsc();

    boolean existsByName(String name);

    boolean existsByNameAndIdNot(String name, Long id);

    List<CallQueue> findByActiveFalseOrderByNameAsc();
}
