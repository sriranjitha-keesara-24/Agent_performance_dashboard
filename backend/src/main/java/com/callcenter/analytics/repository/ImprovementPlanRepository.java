package com.callcenter.analytics.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.callcenter.analytics.entity.ImprovementPlan;
import com.callcenter.analytics.entity.PlanStatus;

public interface ImprovementPlanRepository extends JpaRepository<ImprovementPlan, Long> {

    List<ImprovementPlan> findAllByOrderByIdDesc();

    List<ImprovementPlan> findByStatusOrderByIdDesc(PlanStatus status);

    boolean existsByAgentIdAndStatus(Long agentId, PlanStatus status);

    @Query("SELECT p.agent.id FROM ImprovementPlan p WHERE p.status = :status")
    List<Long> findAgentIdsByStatus(@Param("status") PlanStatus status);
}