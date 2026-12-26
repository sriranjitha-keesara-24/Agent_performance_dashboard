package com.callcenter.analytics.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.callcenter.analytics.dto.AgentPerformance;
import com.callcenter.analytics.dto.GrowthPoint;

@Service
public class GrowthService {

    private static final int WEEKS = 6;

    private final AgentPerformanceService performanceService;

    public GrowthService(AgentPerformanceService performanceService) {
        this.performanceService = performanceService;
    }

    @Transactional(readOnly = true)
    public List<GrowthPoint> growth(Long agentId) {
        List<GrowthPoint> points = new ArrayList<>();
        LocalDate today = LocalDate.now();

        // Oldest week first
        for (int i = WEEKS - 1; i >= 0; i--) {
            LocalDate end = today.minusWeeks(i);
            LocalDate start = end.minusDays(6);
            AgentPerformance agent = performanceService.performance(start, end).stream()
                    .filter(a -> a.agentId().equals(agentId))
                    .findFirst()
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Agent not found"));
            points.add(new GrowthPoint(start, agent.score(), agent.callsHandled()));
        }
        return points;
    }
}