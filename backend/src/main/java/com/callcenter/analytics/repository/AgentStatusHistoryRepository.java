package com.callcenter.analytics.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.callcenter.analytics.entity.AgentStatusHistory;

public interface AgentStatusHistoryRepository extends JpaRepository<AgentStatusHistory, Long> {

    List<AgentStatusHistory> findTop50ByAgentIdOrderByIdDesc(Long agentId);

    @Modifying
    @Query(value = "UPDATE agents SET status = :status WHERE id = :id AND active = TRUE", nativeQuery = true)
    int updateStatus(@Param("id") Long id, @Param("status") String status);
}