package com.callcenter.analytics.service;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.callcenter.analytics.dto.StaffingSlot;
import com.callcenter.analytics.repository.AgentRepository;
import com.callcenter.analytics.repository.CallLogRepository;

@Service
public class StaffingService {

    private static final int WEEKS = 4;
    private static final double TARGET_BUSY = 0.8;

    private final CallLogRepository callLogRepository;
    private final AgentRepository agentRepository;

    public StaffingService(CallLogRepository callLogRepository, AgentRepository agentRepository) {
        this.callLogRepository = callLogRepository;
        this.agentRepository = agentRepository;
    }

    @Transactional(readOnly = true)
    public List<StaffingSlot> recommend() {
        LocalDateTime end = LocalDate.now().atStartOfDay();
        long active = agentRepository.countByStatus().stream()
                .mapToLong(s -> s.getTotal())
                .sum();

        return callLogRepository.hourlyVolume(end.minusWeeks(WEEKS), end).stream()
                .map(row -> {
                    double calls = (double) row.getTotalCalls() / WEEKS;
                    // 300 seconds is used when a slot has no answered calls
                    double handle = row.getAvgHandleSeconds() == null ? 300 : row.getAvgHandleSeconds();
                    long required = (long) Math.ceil(calls * handle / 3600 / TARGET_BUSY);
                    return new StaffingSlot(
                            DayOfWeek.of(row.getDayNumber() + 1).name(),
                            row.getHourOfDay(),
                            Math.round(calls * 10.0) / 10.0,
                            required,
                            active,
                            required > active ? "SHORT_STAFFED" : "OK");
                })
                .toList();
    }
}