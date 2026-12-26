package com.callcenter.analytics.service;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.callcenter.analytics.dto.AgentPerformance;
import com.callcenter.analytics.dto.ImprovementCandidate;
import com.callcenter.analytics.dto.PlanRequest;
import com.callcenter.analytics.dto.PlanResponse;
import com.callcenter.analytics.entity.Agent;
import com.callcenter.analytics.entity.FocusArea;
import com.callcenter.analytics.entity.ImprovementPlan;
import com.callcenter.analytics.entity.PlanStatus;
import com.callcenter.analytics.repository.AgentRepository;
import com.callcenter.analytics.repository.ImprovementPlanRepository;

@Service
public class ImprovementService {

    private static final int BASELINE_DAYS = 30;
    private static final int CURRENT_DAYS = 14;

    private record Focus(FocusArea area, String text) {
    }

    private final ImprovementPlanRepository planRepository;
    private final AgentRepository agentRepository;
    private final AgentPerformanceService performanceService;

    public ImprovementService(ImprovementPlanRepository planRepository,
            AgentRepository agentRepository, AgentPerformanceService performanceService) {
        this.planRepository = planRepository;
        this.agentRepository = agentRepository;
        this.performanceService = performanceService;
    }

    // ---------- Who needs improvement ----------

    @Transactional(readOnly = true)
    public List<ImprovementCandidate> candidates(double threshold) {
        if (threshold < 1 || threshold > 100) {
            throw bad("threshold must be between 1 and 100");
        }
        List<AgentPerformance> all = scores(BASELINE_DAYS);
        Set<Long> withPlan = new HashSet<>(planRepository.findAgentIdsByStatus(PlanStatus.ACTIVE));
        double[] team = teamAverages(all);

        List<ImprovementCandidate> result = new ArrayList<>();
        for (AgentPerformance a : all) {
            if (a.score() == null || withPlan.contains(a.agentId())) {
                continue;
            }
            boolean low = a.score() < threshold;
            boolean declining = "DECLINED".equals(a.trend());
            if (!low && !declining) {
                continue;
            }

            Focus focus = focusFor(a, team[0], team[1]);
            List<String> reasons = new ArrayList<>();
            if (low) {
                reasons.add(String.format("Score %.1f is below %.0f", a.score(), threshold));
            }
            if (declining && a.scoreChange() != null) {
                reasons.add(String.format("Score fell %.1f points compared with the previous period",
                        Math.abs(a.scoreChange())));
            }
            reasons.add(focus.text());

            result.add(new ImprovementCandidate(a.agentId(), a.employeeCode(), a.fullName(),
                    a.score(), a.trend(), a.scoreChange(), focus.area().name(),
                    String.join(". ", reasons) + "."));
        }
        result.sort(Comparator.comparingDouble(ImprovementCandidate::score));
        return result;
    }

    // ---------- Plans ----------

    @Transactional(readOnly = true)
    public List<PlanResponse> list(PlanStatus status) {
        List<ImprovementPlan> plans = status == null
                ? planRepository.findAllByOrderByIdDesc()
                : planRepository.findByStatusOrderByIdDesc(status);
        Map<Long, Double> current = currentScores();
        return plans.stream().map(p -> toResponse(p, current)).toList();
    }

    @Transactional
    public PlanResponse create(PlanRequest r) {
        Agent agent = agentRepository.findById(r.agentId())
                .filter(Agent::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Agent not found"));
        if (planRepository.existsByAgentIdAndStatus(agent.getId(), PlanStatus.ACTIVE)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This agent already has an active improvement plan");
        }
        LocalDate today = LocalDate.now();
        if (!r.dueDate().isAfter(today)) {
            throw bad("dueDate must be in the future");
        }
        Double baseline = scoreOf(agent.getId(), BASELINE_DAYS);
        if (baseline == null) {
            throw bad("This agent has no answered calls in the last 30 days, so there is no baseline score");
        }
        if (r.targetScore() <= baseline) {
            throw bad("targetScore must be higher than the current score of " + baseline);
        }

        ImprovementPlan plan = new ImprovementPlan(agent, r.focusArea(), r.title(),
                r.trainingPlan(), baseline, r.targetScore(), today, r.dueDate());
        return toResponse(planRepository.save(plan), currentScores());
    }

    @Transactional
    public PlanResponse complete(Long id, String notes) {
        ImprovementPlan plan = findActive(id);
        plan.complete(scoreOf(plan.getAgent().getId(), CURRENT_DAYS), notes);
        return toResponse(planRepository.save(plan), currentScores());
    }

    @Transactional
    public PlanResponse cancel(Long id, String notes) {
        ImprovementPlan plan = findActive(id);
        plan.cancel(notes);
        return toResponse(planRepository.save(plan), currentScores());
    }

    // ---------- Helpers ----------

    private ImprovementPlan findActive(Long id) {
        ImprovementPlan plan = planRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Plan not found"));
        if (plan.getStatus() != PlanStatus.ACTIVE) {
            throw bad("Only active plans can be closed");
        }
        return plan;
    }

    private List<AgentPerformance> scores(int days) {
        LocalDate today = LocalDate.now();
        return performanceService.performance(today.minusDays(days - 1L), today);
    }

    private Double scoreOf(Long agentId, int days) {
        for (AgentPerformance a : scores(days)) {
            if (a.agentId().equals(agentId)) {
                return a.score();
            }
        }
        return null;
    }

    private Map<Long, Double> currentScores() {
        Map<Long, Double> map = new HashMap<>();
        for (AgentPerformance a : scores(CURRENT_DAYS)) {
            if (a.score() != null) {
                map.put(a.agentId(), a.score());
            }
        }
        return map;
    }

    // Team average handle time and wait, weighted by the calls each agent handled
    private double[] teamAverages(List<AgentPerformance> all) {
        double calls = 0;
        double handle = 0;
        double wait = 0;
        for (AgentPerformance a : all) {
            calls += a.callsHandled();
            handle += a.avgHandleTimeSeconds() * a.callsHandled();
            wait += a.avgWaitSeconds() * a.callsHandled();
        }
        return calls == 0 ? new double[] { 0, 0 } : new double[] { handle / calls, wait / calls };
    }

    // The area where the agent loses the most of the 100 score points
    private Focus focusFor(AgentPerformance a, double teamAht, double teamWait) {
        double aht = a.avgHandleTimeSeconds();
        double wait = a.avgWaitSeconds();
        double fcrLoss = a.firstCallResolutionRate() == null
                ? 0
                : 50 * (1 - a.firstCallResolutionRate() / 100);
        double handleLoss = (aht <= 0 || teamAht <= 0) ? 0 : 30 * (1 - Math.min(1, teamAht / aht));
        double waitLoss = (wait <= 0 || teamWait <= 0) ? 0 : 20 * (1 - Math.min(1, teamWait / wait));

        double max = Math.max(fcrLoss, Math.max(handleLoss, waitLoss));
        if (max < 1) {
            return new Focus(FocusArea.GENERAL, "No single weak area, so a general coaching review is suggested");
        }
        if (max == fcrLoss) {
            return new Focus(FocusArea.FIRST_CALL_RESOLUTION,
                    String.format("Most points are lost on first call resolution (%.1f%%)",
                            a.firstCallResolutionRate()));
        }
        if (max == handleLoss) {
            return new Focus(FocusArea.HANDLE_TIME,
                    String.format("Most points are lost on handle time (%s per call, team average %s)",
                            mmss(aht), mmss(teamAht)));
        }
        return new Focus(FocusArea.CUSTOMER_WAIT,
                String.format("Most points are lost on customer wait (%.0f s average, team average %.0f s)",
                        wait, teamWait));
    }

    private PlanResponse toResponse(ImprovementPlan p, Map<Long, Double> currentScores) {
        Agent agent = p.getAgent();
        Double current = p.getStatus() == PlanStatus.ACTIVE
                ? currentScores.get(agent.getId())
                : p.getFinalScore();

        Double change = current == null ? null : round1(current - p.getBaselineScore());
        Double progress = null;
        if (current != null) {
            double span = p.getTargetScore() - p.getBaselineScore();
            double raw = span <= 0 ? 100 : (current - p.getBaselineScore()) / span * 100;
            progress = round1(Math.max(0, Math.min(100, raw)));
        }

        String progressStatus;
        if (current == null) {
            progressStatus = "NO_DATA";
        } else if (current >= p.getTargetScore()) {
            progressStatus = "TARGET_REACHED";
        } else if (change >= 2) {
            progressStatus = "IMPROVING";
        } else if (change <= -2) {
            progressStatus = "DECLINING";
        } else {
            progressStatus = "NO_CHANGE";
        }

        long daysLeft = ChronoUnit.DAYS.between(LocalDate.now(), p.getDueDate());
        boolean overdue = p.getStatus() == PlanStatus.ACTIVE && daysLeft < 0;

        return new PlanResponse(p.getId(), agent.getId(), agent.getFullName(), agent.getEmployeeCode(),
                p.getFocusArea().name(), p.getTitle(), p.getTrainingPlan(), p.getBaselineScore(),
                p.getTargetScore(), current, change, progress, progressStatus, p.getStartDate(),
                p.getDueDate(), daysLeft, overdue, p.getStatus().name(), p.getNotes(),
                p.getCompletedAt());
    }

    private ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }

    private double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private String mmss(double seconds) {
        long total = Math.round(seconds);
        return (total / 60) + ":" + String.format("%02d", total % 60);
    }
}