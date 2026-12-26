package com.callcenter.analytics.service;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.callcenter.analytics.dto.AgentSatisfaction;
import com.callcenter.analytics.dto.FeedbackItem;
import com.callcenter.analytics.dto.FeedbackSummary;
import com.callcenter.analytics.repository.CallLogRepository;
import com.callcenter.analytics.repository.CustomerFeedbackRepository;

@Service
public class FeedbackService {

    private final CustomerFeedbackRepository feedbackRepository;
    private final CallLogRepository callLogRepository;

    public FeedbackService(CustomerFeedbackRepository feedbackRepository,
            CallLogRepository callLogRepository) {
        this.feedbackRepository = feedbackRepository;
        this.callLogRepository = callLogRepository;
    }

    @Transactional(readOnly = true)
    public FeedbackSummary summary(LocalDate from, LocalDate to) {
        LocalDate[] range = range(from, to);
        var start = range[0].atStartOfDay();
        var end = range[1].plusDays(1).atStartOfDay();

        CustomerFeedbackRepository.SummaryRow r = feedbackRepository.summary(start, end);
        long responses = n(r.getResponses());
        long answeredCalls = n(callLogRepository.summary(start, end).getAnsweredCalls());

        Map<Integer, Long> distribution = new LinkedHashMap<>();
        distribution.put(1, n(r.getR1()));
        distribution.put(2, n(r.getR2()));
        distribution.put(3, n(r.getR3()));
        distribution.put(4, n(r.getR4()));
        distribution.put(5, n(r.getR5()));

        return new FeedbackSummary(responses, round(r.getAvgRating()),
                pct(n(r.getPositive()), responses), n(r.getPositive()), n(r.getNeutral()),
                n(r.getNegative()), pct(responses, answeredCalls), distribution);
    }

    @Transactional(readOnly = true)
    public List<AgentSatisfaction> byAgent(LocalDate from, LocalDate to) {
        LocalDate[] range = range(from, to);
        return feedbackRepository.agentStats(range[0].atStartOfDay(),
                        range[1].plusDays(1).atStartOfDay()).stream()
                .map(a -> {
                    long responses = n(a.getResponses());
                    return new AgentSatisfaction(a.getAgentId(), a.getEmployeeCode(),
                            a.getFullName(), responses,
                            responses == 0 ? null : round(a.getAvgRating()),
                            responses == 0 ? null : pct(n(a.getPositive()), responses),
                            n(a.getNegative()));
                })
                // Best rated first; agents without ratings go last
                .sorted(Comparator.comparing(AgentSatisfaction::avgRating,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<FeedbackItem> list(Long agentId, Integer rating, LocalDate from, LocalDate to,
            int page, int size) {
        if (rating != null && (rating < 1 || rating > 5)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "rating must be between 1 and 5");
        }
        LocalDate[] range = range(from, to);
        return feedbackRepository.search(agentId, rating, range[0].atStartOfDay(),
                range[1].plusDays(1).atStartOfDay(),
                PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100)));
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
        return total == 0 ? 0 : Math.round(part * 1000.0 / total) / 10.0;
    }

    private double round(Double value) {
        return value == null ? 0 : Math.round(value * 100.0) / 100.0;
    }
}