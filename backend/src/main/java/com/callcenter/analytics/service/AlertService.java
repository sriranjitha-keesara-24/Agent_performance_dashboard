package com.callcenter.analytics.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.callcenter.analytics.dto.AlertCount;
import com.callcenter.analytics.dto.AlertResponse;
import com.callcenter.analytics.dto.EvaluationResult;
import com.callcenter.analytics.entity.Alert;
import com.callcenter.analytics.entity.AlertSeverity;
import com.callcenter.analytics.entity.AlertStatus;
import com.callcenter.analytics.entity.AlertType;
import com.callcenter.analytics.entity.AgentStatus;
import com.callcenter.analytics.repository.AgentRepository;
import com.callcenter.analytics.repository.AlertRepository;
import com.callcenter.analytics.repository.CallLogRepository;
import com.callcenter.analytics.repository.CustomerFeedbackRepository;

@Service
public class AlertService {

    private static final int MIN_CALLS = 20;

    private record Finding(String key, AlertType type, AlertSeverity severity,
            String title, String message, Long agentId, Long queueId) {
    }

    private final AlertRepository alertRepository;
    private final CallLogRepository callLogRepository;
    private final CustomerFeedbackRepository feedbackRepository;
    private final AgentRepository agentRepository;

    private final double missedRateLimit;
    private final double handleTimeIncreaseLimit;
    private final double lowCsatLimit;
    private final long minResponses;
    private final long minAvailableAgents;
    private final int overloadMinWait;

    public AlertService(AlertRepository alertRepository, CallLogRepository callLogRepository,
            CustomerFeedbackRepository feedbackRepository, AgentRepository agentRepository,
            @Value("${alerts.missed-rate-threshold:8}") double missedRateLimit,
            @Value("${alerts.handle-time-increase-percent:15}") double handleTimeIncreaseLimit,
            @Value("${alerts.low-csat-percent:60}") double lowCsatLimit,
            @Value("${alerts.min-feedback-responses:10}") long minResponses,
            @Value("${alerts.min-available-agents:1}") long minAvailableAgents,
            @Value("${alerts.overload-min-wait-seconds:30}") int overloadMinWait) {
        this.alertRepository = alertRepository;
        this.callLogRepository = callLogRepository;
        this.feedbackRepository = feedbackRepository;
        this.agentRepository = agentRepository;
        this.missedRateLimit = missedRateLimit;
        this.handleTimeIncreaseLimit = handleTimeIncreaseLimit;
        this.lowCsatLimit = lowCsatLimit;
        this.minResponses = minResponses;
        this.minAvailableAgents = minAvailableAgents;
        this.overloadMinWait = overloadMinWait;
    }

    // ---------- Reading and updating alerts ----------

    @Transactional(readOnly = true)
    public List<AlertResponse> list(AlertStatus status) {
        List<AlertStatus> statuses = status == null
                ? List.of(AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED)
                : List.of(status);
        List<Alert> alerts = alertRepository
                .findByStatusInOrderByCreatedAtDesc(statuses, PageRequest.of(0, 100)).getContent();
        // High severity first; newest first inside each group
        return alerts.stream()
                .sorted(Comparator.comparingInt((Alert a) -> a.getSeverity().ordinal()))
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public AlertCount count() {
        long open = alertRepository.countByStatus(AlertStatus.OPEN);
        long acknowledged = alertRepository.countByStatus(AlertStatus.ACKNOWLEDGED);
        return new AlertCount(open, open + acknowledged);
    }

    @Transactional
    public AlertResponse acknowledge(Long id) {
        Alert alert = alertRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Alert not found"));
        if (alert.getStatus() == AlertStatus.RESOLVED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Alert is already resolved");
        }
        alert.acknowledge();
        return toResponse(alertRepository.save(alert));
    }

    // ---------- Running the rules ----------

    @Transactional
    public EvaluationResult evaluate() {
        LocalDate today = LocalDate.now();
        LocalDateTime end = today.plusDays(1).atStartOfDay();
        LocalDateTime weekStart = today.minusDays(6).atStartOfDay();
        LocalDateTime previousStart = today.minusDays(13).atStartOfDay();
        LocalDateTime monthStart = today.minusDays(29).atStartOfDay();

        List<Finding> findings = new ArrayList<>();
        checkMissedRate(findings, weekStart, end);
        checkHandleTime(findings, previousStart, weekStart, end);
        checkSatisfaction(findings, monthStart, end);
        checkQueueOverload(findings, weekStart, end);
        checkAvailability(findings);
        return sync(findings);
    }

    private void checkMissedRate(List<Finding> findings, LocalDateTime start, LocalDateTime end) {
        CallLogRepository.SummaryRow s = callLogRepository.summary(start, end);
        long total = n(s.getTotalCalls());
        long missed = n(s.getMissedCalls());
        if (total < MIN_CALLS) {
            return;
        }
        double rate = round1(missed * 100.0 / total);
        if (rate > missedRateLimit) {
            AlertSeverity severity = rate > missedRateLimit * 2 ? AlertSeverity.HIGH : AlertSeverity.MEDIUM;
            findings.add(new Finding("HIGH_MISSED_RATE:team", AlertType.HIGH_MISSED_RATE, severity,
                    "High missed call rate",
                    String.format(
                            "Missed call rate is %.1f%% over the last 7 days (%d of %d calls). The limit is %.1f%%.",
                            rate, missed, total, missedRateLimit),
                    null, null));
        }
    }

    private void checkHandleTime(List<Finding> findings, LocalDateTime previousStart,
            LocalDateTime weekStart, LocalDateTime end) {
        CallLogRepository.SummaryRow current = callLogRepository.summary(weekStart, end);
        CallLogRepository.SummaryRow previous = callLogRepository.summary(previousStart, weekStart);
        if (n(current.getAnsweredCalls()) < MIN_CALLS || n(previous.getAnsweredCalls()) < MIN_CALLS) {
            return;
        }
        Double now = current.getAvgHandleSeconds();
        Double before = previous.getAvgHandleSeconds();
        if (now == null || before == null || before == 0) {
            return;
        }
        double increase = round1((now - before) / before * 100);
        if (increase > handleTimeIncreaseLimit) {
            AlertSeverity severity = increase > handleTimeIncreaseLimit * 2
                    ? AlertSeverity.HIGH
                    : AlertSeverity.MEDIUM;
            findings.add(new Finding("INCREASED_HANDLE_TIME:team", AlertType.INCREASED_HANDLE_TIME, severity,
                    "Average handle time increased",
                    String.format("Average handle time rose %.1f%% (%s to %s) compared with the previous 7 days.",
                            increase, mmss(before), mmss(now)),
                    null, null));
        }
    }

    private void checkSatisfaction(List<Finding> findings, LocalDateTime start, LocalDateTime end) {
        for (CustomerFeedbackRepository.AgentRow row : feedbackRepository.agentStats(start, end)) {
            long responses = n(row.getResponses());
            if (responses < minResponses) {
                continue;
            }
            double csat = round1(n(row.getPositive()) * 100.0 / responses);
            if (csat < lowCsatLimit) {
                AlertSeverity severity = csat < lowCsatLimit / 2 ? AlertSeverity.HIGH : AlertSeverity.MEDIUM;
                findings.add(new Finding("LOW_SATISFACTION:agent:" + row.getAgentId(),
                        AlertType.LOW_SATISFACTION, severity,
                        "Low customer satisfaction: " + row.getFullName(),
                        String.format(
                                "Only %.1f%% of customers rated %s 4 or 5 over the last 30 days (%d ratings). The target is %.0f%%.",
                                csat, row.getFullName(), responses, lowCsatLimit),
                        row.getAgentId(), null));
            }
        }
    }

    private void checkQueueOverload(List<Finding> findings, LocalDateTime start, LocalDateTime end) {
        // Rows are sorted worst first, so we keep only the first row of each queue
        Map<Long, CallLogRepository.OverloadRow> worstPerQueue = new LinkedHashMap<>();
        for (CallLogRepository.OverloadRow row : callLogRepository.overloadedHours(overloadMinWait, start, end)) {
            worstPerQueue.putIfAbsent(row.getQueueId(), row);
        }
        for (CallLogRepository.OverloadRow row : worstPerQueue.values()) {
            long waiting = n(row.getWaiting());
            int limit = row.getMaxWaiting() == null ? 0 : row.getMaxWaiting();
            AlertSeverity severity = waiting > limit * 2L ? AlertSeverity.HIGH : AlertSeverity.MEDIUM;
            findings.add(new Finding("QUEUE_OVERLOAD:queue:" + row.getQueueId(),
                    AlertType.QUEUE_OVERLOAD, severity,
                    "Queue overload: " + row.getQueueName(),
                    String.format("%d calls waited %d+ seconds in the hour starting %s, above the queue limit of %d.",
                            waiting, overloadMinWait, row.getHourBucket(), limit),
                    null, row.getQueueId()));
        }
    }

    private void checkAvailability(List<Finding> findings) {
        long total = 0;
        long available = 0;
        for (AgentRepository.StatusCount row : agentRepository.countByStatus()) {
            total += n(row.getTotal());
            if (row.getStatus() == AgentStatus.AVAILABLE) {
                available += n(row.getTotal());
            }
        }
        if (total > 0 && available < minAvailableAgents) {
            AlertSeverity severity = available == 0 ? AlertSeverity.HIGH : AlertSeverity.MEDIUM;
            findings.add(new Finding("LOW_AVAILABILITY:team", AlertType.LOW_AVAILABILITY, severity,
                    "Low agent availability",
                    String.format("Only %d of %d active agents are available right now. The minimum is %d.",
                            available, total, minAvailableAgents),
                    null, null));
        }
    }

    // Compares what is wrong now with the alerts already stored
    private EvaluationResult sync(List<Finding> findings) {
        List<Alert> active = alertRepository.findByStatusIn(List.of(AlertStatus.OPEN, AlertStatus.ACKNOWLEDGED));
        Map<String, Alert> byKey = new HashMap<>();
        for (Alert alert : active) {
            byKey.put(alert.getAlertKey(), alert);
        }

        Set<String> firing = new HashSet<>();
        int created = 0;
        int updated = 0;
        int resolved = 0;

        for (Finding f : findings) {
            firing.add(f.key());
            Alert existing = byKey.get(f.key());
            if (existing == null) {
                alertRepository.save(new Alert(f.key(), f.type(), f.severity(), f.title(),
                        f.message(), f.agentId(), f.queueId()));
                created++;
            } else {
                existing.refresh(f.severity(), f.title(), f.message());
                alertRepository.save(existing);
                updated++;
            }
        }

        // The problem is gone, so the alert closes by itself
        for (Alert alert : active) {
            if (!firing.contains(alert.getAlertKey())) {
                alert.resolve();
                alertRepository.save(alert);
                resolved++;
            }
        }
        return new EvaluationResult(created, updated, resolved);
    }

    private AlertResponse toResponse(Alert a) {
        return new AlertResponse(a.getId(), a.getType().name(), a.getSeverity().name(),
                a.getTitle(), a.getMessage(), a.getAgentId(), a.getQueueId(),
                a.getStatus().name(), a.getCreatedAt(), a.getResolvedAt());
    }

    private long n(Long value) {
        return value == null ? 0 : value;
    }

    private double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }

    private String mmss(double seconds) {
        long total = Math.round(seconds);
        return (total / 60) + ":" + String.format("%02d", total % 60);
    }
}