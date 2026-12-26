package com.callcenter.analytics.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.callcenter.analytics.dto.Anomaly;
import com.callcenter.analytics.repository.CallLogRepository;

@Service
public class AnomalyService {

    private final CallLogRepository callLogRepository;

    public AnomalyService(CallLogRepository callLogRepository) {
        this.callLogRepository = callLogRepository;
    }

    @Transactional(readOnly = true)
    public List<Anomaly> detect() {
        List<Anomaly> result = new ArrayList<>();
        // Today is left out because the day is not finished
        LocalDateTime end = LocalDate.now().atStartOfDay();
        checkDays(result, end);
        checkAgents(result, end);
        return result;
    }

    // Each day is compared with the 7 days (with calls) before it
    private void checkDays(List<Anomaly> result, LocalDateTime end) {
        List<CallLogRepository.DailyRow> days = callLogRepository.dailyTrend(end.minusDays(30), end);
        for (int i = 3; i < days.size(); i++) {
            CallLogRepository.DailyRow day = days.get(i);
            List<CallLogRepository.DailyRow> before = days.subList(Math.max(0, i - 7), i);

            double usualCalls = before.stream().mapToLong(d -> d.getTotalCalls()).average().orElse(0);
            long total = day.getTotalCalls();
            double missedRate = total == 0 ? 0 : day.getMissedCalls() * 100.0 / total;
            double usualMissed = before.stream().mapToLong(d -> d.getMissedCalls()).sum() * 100.0
                    / before.stream().mapToLong(d -> d.getTotalCalls()).sum();

            if (total >= 10 && total > usualCalls * 1.5) {
                result.add(new Anomaly("Team", day.getBucket(), "CALL_SPIKE",
                        String.format("%d calls, usually about %.0f", total, usualCalls)));
            }
            if (usualCalls >= 10 && total < usualCalls * 0.5) {
                result.add(new Anomaly("Team", day.getBucket(), "CALL_DROP",
                        String.format("Only %d calls, usually about %.0f", total, usualCalls)));
            }
            if (total >= 10 && missedRate > usualMissed + 10) {
                result.add(new Anomaly("Team", day.getBucket(), "MISSED_SPIKE",
                        String.format("Missed rate %.1f%%, usually %.1f%%", missedRate, usualMissed)));
            }
        }
    }

    // Each agent's last 7 days are compared with their own previous 30 days
    private void checkAgents(List<Anomaly> result, LocalDateTime end) {
        LocalDateTime recentStart = end.minusDays(7);
        Map<Long, CallLogRepository.AgentRow> usual = callLogRepository
                .agentStats(recentStart.minusDays(30), recentStart).stream()
                .collect(Collectors.toMap(CallLogRepository.AgentRow::getAgentId, Function.identity()));

        for (CallLogRepository.AgentRow now : callLogRepository.agentStats(recentStart, end)) {
            CallLogRepository.AgentRow past = usual.get(now.getAgentId());
            if (past == null || now.getAnsweredCalls() < 5 || past.getAnsweredCalls() < 5) {
                continue;
            }
            double nowAht = (double) now.getHandleSecondsSum() / now.getAnsweredCalls();
            double pastAht = (double) past.getHandleSecondsSum() / past.getAnsweredCalls();
            if (pastAht > 0 && Math.abs(nowAht - pastAht) / pastAht >= 0.3) {
                result.add(new Anomaly(now.getFullName(), "Last 7 days", "HANDLE_TIME_CHANGE",
                        String.format("Average handle time %.0fs, usually %.0fs", nowAht, pastAht)));
            }
            double nowMissed = now.getMissedCalls() * 100.0
                    / (now.getAnsweredCalls() + now.getMissedCalls());
            double pastMissed = past.getMissedCalls() * 100.0
                    / (past.getAnsweredCalls() + past.getMissedCalls());
            if (nowMissed > pastMissed + 10) {
                result.add(new Anomaly(now.getFullName(), "Last 7 days", "MISSED_SPIKE",
                        String.format("Missed rate %.1f%%, usually %.1f%%", nowMissed, pastMissed)));
            }
        }
    }
}