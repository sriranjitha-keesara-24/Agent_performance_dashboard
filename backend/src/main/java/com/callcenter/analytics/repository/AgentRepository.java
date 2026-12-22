package com.callcenter.analytics.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.data.domain.Pageable;
import com.callcenter.analytics.entity.Agent;
import java.util.List;

public interface AgentRepository extends JpaRepository<Agent, Long> {
    Page<Agent> findByActiveTrueAndFullNameContainingIgnoreCase(String name, Pageable pageable);

    boolean existsByEmployeeCode(String employeeCode);

    boolean existsByEmail(String email);

    boolean existsByEmployeeCodeAndIdNot(String employeeCode, Long id);

    boolean existsByEmailAndIdNot(String email, Long id);

    @Modifying
    @Query(value = "DELETE FROM agent_queue WHERE agent_id = :id", nativeQuery = true)
    void removeQueueLinks(@Param("id") Long id);

    List<Agent> findByActiveTrue();
}
