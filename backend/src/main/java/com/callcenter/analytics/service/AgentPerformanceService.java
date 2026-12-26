package com.callcenter.analytics.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.callcenter.analytics.dto.AgentPerformance;
import com.callcenter.analytics.repository.CallLogRepository;
import com.callcenter.analytics.repository.CustomerFeedbackRepository;

@Service
public class AgentPerformanceService {

    private static final double FCR_POINTS = 40;
    private static final double HANDLE_POINTS = 25;
    private static final double WAIT_POINTS = 15;
    private static final double CSAT_POINTS = 20;

    private final CallLogRepository callLogRepository;
    private final CustomerFeedbackRepository feedbackRepository;

    public AgentPerformanceService(CallLogRepository callLogRepository,
            CustomerFeedbackRepository feedbackRepository) {
        this.callLogRepository = callLogRepository;
        this.feedbackRepository = feedbackRepository;
    }

    private record Metrics(long agentId, String code, String name, long answered, long missed,
            double aht, double avgWait, Double fcr, Double csat, Double score) {
    }

    @Transactional(readOnly = true)
    public List<AgentPerformance> performance(LocalDate from, LocalDate to) {
        LocalDate end = to == null ? LocalDate.now() : to;
        LocalDate start = from == null ? end.minusDays(29) : from;
        if (start.isAfter(end)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "'from' must not be after 'to'");
        }

        long days = ChronoUnit.DAYS.between(start, end) + 1;
        LocalDate previousEnd = start.minusDays(1);
        LocalDate previousStart = previousEnd.minusDays(days - 1);

        List<Metrics> current = compute(start, end);
        Map<Long, Metrics> previous = new HashMap<>();
        compute(previousStart, previousEnd).forEach(m -> previous.put(m.agentId(), m));

        // Rank only the agents who have a score, best first
        List<Metrics> ranked = current.stream()
                .filter(m -> m.score() != null)
                .sorted(Comparator.comparing(Metrics::score).reversed())
                .toList();
        Map<Long, Integer> rankOf = new HashMap<>();
        for (int i = 0; i < ranked.size(); i++) {
            rankOf.put(ranked.get(i).agentId(), i + 1);
        }

        List<AgentPerformance> result = new ArrayList<>();
        for (Metrics c : current) {
            Metrics p = previous.get(c.agentId());
            Double previousScore = p == null ? null : p.score();
            Double change = (c.score() == null || previousScore == null)
                    ? null
                    : round(c.score() - previousScore);

            result.add(new AgentPerformance(c.agentId(), c.code(), c.name(),
                    c.answered(), c.missed(), round(c.aht()), round(c.avgWait()), c.fcr(),
                    c.score(), rankOf.get(c.agentId()), previousScore, change,
                    trend(c.score(), change), insight(c, p, change)));
        }

        // Ranked agents first, then agents without a score
        result.sort(Comparator
                .comparing((AgentPerformance a) -> a.rank() == null ? Integer.MAX_VALUE : a.rank())
                .thenComparing(AgentPerformance::fullName));
        return result;
    }

    private List<Metrics> compute(LocalDate from, LocalDate to) {
        LocalDateTime fromTime = from.atStartOfDay();
        LocalDateTime toTime = to.plusDays(1).atStartOfDay();
        List<CallLogRepository.AgentRow> rows = callLogRepository.agentStats(fromTime, toTime);

        Map<Long, Double> csatOf = new HashMap<>();
        long totalResponses = 0, totalPositive = 0;
        for (CustomerFeedbackRepository.AgentRow f : feedbackRepository.agentStats(fromTime, toTime)) {
            long responses = n(f.getResponses());
            if (responses > 0) {
                csatOf.put(f.getAgentId(), round(n(f.getPositive()) * 100.0 / responses));
                totalResponses += responses;
                totalPositive += n(f.getPositive());
            }
        }
        Double teamCsat = totalResponses == 0 ? null : totalPositive * 100.0 / totalResponses;

        long totalAnswered = 0, totalHandle = 0, totalWait = 0, totalResolved = 0, totalKnown = 0;
        for (CallLogRepository.AgentRow r : rows) {
            totalAnswered += n(r.getAnsweredCalls());
            totalHandle += n(r.getHandleSecondsSum());
            totalWait += n(r.getWaitSecondsSum());
            totalResolved += n(r.getResolvedCalls());
            totalKnown += n(r.getResolvedKnown());
        }
        double teamAht = totalAnswered == 0 ? 0 : (double) totalHandle / totalAnswered;
        double teamWait = totalAnswered == 0 ? 0 : (double) totalWait / totalAnswered;
        double teamFcr = totalKnown == 0 ? 0 : totalResolved * 100.0 / totalKnown;

        List<Metrics> result = new ArrayList<>();
        for (CallLogRepository.AgentRow r : rows) {
            long answered = n(r.getAnsweredCalls());
            double aht = answered == 0 ? 0 : (double) n(r.getHandleSecondsSum()) / answered;
            double avgWait = answered == 0 ? 0 : (double) n(r.getWaitSecondsSum()) / answered;
            long known = n(r.getResolvedKnown());
            Double fcr = known == 0 ? null : round(n(r.getResolvedCalls()) * 100.0 / known);
            Double csat = csatOf.get(r.getAgentId());

            Double score = null;
            if (answered > 0) {
                double fcrValue = fcr == null ? teamFcr : fcr;
                double fcrPoints = FCR_POINTS * fcrValue / 100;
                double handlePoints = (aht == 0 || teamAht == 0)
                        ? HANDLE_POINTS
                        : HANDLE_POINTS * Math.min(1, teamAht / aht);
                double waitPoints = (avgWait == 0 || teamWait == 0)
                        ? WAIT_POINTS
                        : WAIT_POINTS * Math.min(1, teamWait / avgWait);
                double callPoints = fcrPoints + handlePoints + waitPoints;

                Double csatValue = csat != null ? csat : teamCsat;
                // With no ratings at all, scale the call points up to 100
                score = round(csatValue == null
                        ? callPoints * 100 / (100 - CSAT_POINTS)
                        : callPoints + CSAT_POINTS * csatValue / 100);
            }
            result.add(new Metrics(r.getAgentId(), r.getEmployeeCode(), r.getFullName(),
                    answered, n(r.getMissedCalls()), aht, avgWait, fcr, csat, score));
        }
        return result;
    }

    private String trend(Double score, Double change) {
        if (score == null) {
            return "NO_DATA";
        }
        if (change == null) {
            return "NO_COMPARISON";
        }
        if (change >= 2) {
            return "IMPROVED";
        }
        if (change <= -2) {
            return "DECLINED";
        }
        return "STABLE";
    }

    private String insight(Metrics c, Metrics p, Double change) {
        if (c.score() == null) {
            return "No answered calls in this period.";
        }
        if (p == null || p.score() == null || change == null) {
            return "No answered calls in the previous period to compare with.";
        }

        List<String> reasons = new ArrayList<>();
        if (p.aht() > 0 && c.aht() > 0) {
            double pct = (c.aht() - p.aht()) / p.aht() * 100;
            if (Math.abs(pct) >= 5) {
                reasons.add("handle time is " + Math.round(Math.abs(pct)) + "% "
                        + (pct < 0 ? "faster" : "slower"));
            }
        }
        if (c.fcr() != null && p.fcr() != null) {
            double diff = c.fcr() - p.fcr();
            if (Math.abs(diff) >= 3) {
                reasons.add("first call resolution " + (diff > 0 ? "rose " : "fell ")
                        + Math.round(Math.abs(diff)) + " points");
            }
        }
        if (p.avgWait() > 0 && c.avgWait() > 0) {
            double pct = (c.avgWait() - p.avgWait()) / p.avgWait() * 100;
            if (Math.abs(pct) >= 10) {
                reasons.add("customers waited " + Math.round(Math.abs(pct)) + "% "
                        + (pct < 0 ? "less" : "longer"));
            }
        }
        if (c.csat() != null && p.csat() != null) {
            double diff = c.csat() - p.csat();
            if (Math.abs(diff) >= 5) {
                reasons.add("customer satisfaction " + (diff > 0 ? "rose " : "fell ")
                        + Math.round(Math.abs(diff)) + " points");
            }
        }

        if (Math.abs(change) < 2 && reasons.isEmpty()) {
            return "Performance is stable compared to the previous period.";
        }
        if (reasons.isEmpty()) {
            return "No single metric changed much; the score moved with the team average.";
        }
        String direction = change > 0 ? "up " + change : change < 0 ? "down " + Math.abs(change) : "unchanged";
        return "Score " + direction + (change == 0 ? "" : " points") + ": " + String.join("; ", reasons) + ".";
    }

    private long n(Long value) {
        return value == null ? 0 : value;
    }

    private double round(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}