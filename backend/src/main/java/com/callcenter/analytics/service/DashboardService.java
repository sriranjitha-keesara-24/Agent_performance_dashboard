package com.callcenter.analytics.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.TemporalAdjusters;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.callcenter.analytics.dto.DashboardSummary;
import com.callcenter.analytics.dto.QueueStat;
import com.callcenter.analytics.dto.TrendPoint;
import com.callcenter.analytics.entity.AgentStatus;
import com.callcenter.analytics.repository.AgentRepository;
import com.callcenter.analytics.repository.CallLogRepository;

@Service
public class DashboardService {

    private final CallLogRepository callLogRepository;
    private final AgentRepository agentRepository;

    public DashboardService(CallLogRepository callLogRepository, AgentRepository agentRepository) {
        this.callLogRepository = callLogRepository;
        this.agentRepository = agentRepository;
    }

    @Transactional(readOnly = true)
    public DashboardSummary summary(LocalDate from, LocalDate to) {
        LocalDate[] range = range(from, to);
        CallLogRepository.SummaryRow r = callLogRepository.summary(
                range[0].atStartOfDay(), range[1].plusDays(1).atStartOfDay());

        long total = n(r.getTotalCalls());
        long missed = n(r.getMissedCalls());

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (AgentStatus s : AgentStatus.values()) {
            byStatus.put(s.name(), 0L);
        }
        agentRepository.countByStatus().forEach(row -> byStatus.put(row.getStatus().name(), row.getTotal()));

        return new DashboardSummary(total, n(r.getAnsweredCalls()), missed,
                pct(missed, total), round(r.getAvgHandleSeconds()), round(r.getAvgWaitSeconds()),
                pct(n(r.getResolvedCalls()), n(r.getResolvedKnown())), byStatus);
    }

    @Transactional(readOnly = true)
    public List<TrendPoint> trend(LocalDate from, LocalDate to, String groupBy) {
        if (!List.of("day", "week", "month").contains(groupBy)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "groupBy must be day, week or month");
        }
        LocalDate[] range = range(from, to);
        List<CallLogRepository.DailyRow> days = callLogRepository.dailyTrend(
                range[0].atStartOfDay(), range[1].plusDays(1).atStartOfDay());

        // Daily rows are merged into weeks or months here
        Map<LocalDate, long[]> buckets = new TreeMap<>();
        for (CallLogRepository.DailyRow d : days) {
            LocalDate date = LocalDate.parse(d.getBucket());
            LocalDate key = switch (groupBy) {
                case "week" -> date.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
                case "month" -> date.withDayOfMonth(1);
                default -> date;
            };
            long[] sums = buckets.computeIfAbsent(key, k -> new long[4]);
            sums[0] += n(d.getTotalCalls());
            sums[1] += n(d.getAnsweredCalls());
            sums[2] += n(d.getMissedCalls());
            sums[3] += n(d.getHandleSecondsSum());
        }

        return buckets.entrySet().stream()
                .map(e -> {
                    long[] s = e.getValue();
                    double aht = s[1] == 0 ? 0 : (double) s[3] / s[1];
                    return new TrendPoint(e.getKey().toString(), s[0], s[1], s[2],
                            pct(s[2], s[0]), round(aht));
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<QueueStat> queues(LocalDate from, LocalDate to) {
        LocalDate[] range = range(from, to);
        LocalDateTime start = range[0].atStartOfDay();
        LocalDateTime end = range[1].plusDays(1).atStartOfDay();
        return callLogRepository.queueStats(start, end).stream()
                .map(q -> new QueueStat(q.getQueueName(), n(q.getTotalCalls()),
                        n(q.getAnsweredCalls()), n(q.getMissedCalls()),
                        pct(n(q.getMissedCalls()), n(q.getTotalCalls())),
                        round(q.getAvgWaitSeconds()), round(q.getAvgHandleSeconds())))
                .toList();
    }

    private LocalDate[] range(LocalDate from, LocalDate to) {
        LocalDate end = to == null ? LocalDate.now() : to;
        LocalDate start = from == null ? end.minusDays(29) : from;
        if (start.isAfter(end)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "'from' must not be after 'to'");
        }
        return new LocalDate[] { start, end };
    }

    private long n(Long value) {
        return value == null ? 0 : value;
    }

    private double pct(long part, long total) {
        return total == 0 ? 0 : round(part * 100.0 / total);
    }

    private double round(Double value) {
        return value == null ? 0 : Math.round(value * 10.0) / 10.0;
    }
}