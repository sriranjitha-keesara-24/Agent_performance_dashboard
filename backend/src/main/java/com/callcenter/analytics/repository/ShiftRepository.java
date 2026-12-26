package com.callcenter.analytics.repository;

import java.time.DayOfWeek;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import com.callcenter.analytics.entity.Shift;

public interface ShiftRepository extends JpaRepository<Shift, Long> {

    @Query("SELECT s FROM Shift s WHERE s.agentId IN (SELECT a.id FROM Agent a WHERE a.active = true)")
    List<Shift> findForActiveAgents();

    boolean existsByAgentIdAndDayOfWeek(Long agentId, DayOfWeek dayOfWeek);
}