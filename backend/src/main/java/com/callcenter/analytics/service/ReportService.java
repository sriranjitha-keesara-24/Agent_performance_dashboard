package com.callcenter.analytics.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.temporal.TemporalAdjusters;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.callcenter.analytics.dto.ReportResponse;
import com.callcenter.analytics.repository.CallLogRepository;

@Service
public class ReportService {

    public enum Type { AGENT, QUEUE }

    public enum Period { DAILY, WEEKLY, MONTHLY }

    private final AgentPerformanceService performanceService;
    private final CallLogRepository callLogRepository;

    public ReportService(AgentPerformanceService performanceService,
            CallLogRepository callLogRepository) {
        this.performanceService = performanceService;
        this.callLogRepository = callLogRepository;
    }

    @Transactional(readOnly = true)
    public ReportResponse build(Type type, Period period, LocalDate date) {
        LocalDate day = date == null ? LocalDate.now() : date;
        LocalDate from = switch (period) {
            case DAILY -> day;
            case WEEKLY -> day.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
            case MONTHLY -> day.withDayOfMonth(1);
        };
        LocalDate to = switch (period) {
            case DAILY -> day;
            case WEEKLY -> from.plusDays(6);
            case MONTHLY -> day.with(TemporalAdjusters.lastDayOfMonth());
        };
        return type == Type.AGENT ? agentReport(period, from, to) : queueReport(period, from, to);
    }

    private ReportResponse agentReport(Period period, LocalDate from, LocalDate to) {
        List<String> columns = List.of("Code", "Agent", "Answered", "Missed",
                "Avg handle (s)", "Avg wait (s)", "FCR %", "Score");
        List<List<String>> rows = performanceService.performance(from, to).stream()
                .map(a -> List.of(a.employeeCode(), a.fullName(),
                        String.valueOf(a.callsHandled()), String.valueOf(a.missedCalls()),
                        String.valueOf(a.avgHandleTimeSeconds()), String.valueOf(a.avgWaitSeconds()),
                        text(a.firstCallResolutionRate()), text(a.score())))
                .toList();
        return new ReportResponse(period + " agent report", from, to, columns, rows);
    }

    private ReportResponse queueReport(Period period, LocalDate from, LocalDate to) {
        List<String> columns = List.of("Queue", "Total", "Answered", "Missed",
                "Avg handle (s)", "Avg wait (s)");
        List<List<String>> rows = callLogRepository
                .queueStats(from.atStartOfDay(), to.plusDays(1).atStartOfDay()).stream()
                .map(q -> List.of(q.getQueueName(),
                        String.valueOf(q.getTotalCalls()), String.valueOf(q.getAnsweredCalls()),
                        String.valueOf(q.getMissedCalls()),
                        rounded(q.getAvgHandleSeconds()), rounded(q.getAvgWaitSeconds())))
                .toList();
        return new ReportResponse(period + " queue report", from, to, columns, rows);
    }

    private String text(Double value) {
        return value == null ? "-" : String.valueOf(value);
    }

    private String rounded(Double value) {
        return value == null ? "-" : String.valueOf(Math.round(value * 10.0) / 10.0);
    }
}