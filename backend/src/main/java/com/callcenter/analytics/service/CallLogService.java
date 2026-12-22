package com.callcenter.analytics.service;

import java.time.LocalDate;
import java.time.LocalDateTime;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.callcenter.analytics.dto.CallLogResponse;
import com.callcenter.analytics.entity.CallLog;
import com.callcenter.analytics.entity.CallStatus;
import com.callcenter.analytics.repository.CallLogRepository;

@Service
public class CallLogService {

    private final CallLogRepository callLogRepository;

    public CallLogService(CallLogRepository callLogRepository) {
        this.callLogRepository = callLogRepository;
    }

    @Transactional(readOnly = true)
    public Page<CallLogResponse> search(Long agentId, Long queueId, CallStatus status,
            LocalDate from, LocalDate to, int page, int size) {
        LocalDateTime start = from == null ? LocalDateTime.of(1970, 1, 1, 0, 0) : from.atStartOfDay();
        LocalDateTime end = to == null ? LocalDateTime.of(2100, 1, 1, 0, 0) : to.plusDays(1).atStartOfDay();
        PageRequest pageable = PageRequest.of(Math.max(page, 0), Math.min(Math.max(size, 1), 100),
                Sort.by(Sort.Direction.DESC, "callStart"));
        return callLogRepository.search(agentId, queueId, status, start, end, pageable)
                .map(this::toResponse);
    }

    private CallLogResponse toResponse(CallLog c) {
        return new CallLogResponse(c.getId(), c.getCallId(),
                c.getAgent() == null ? null : c.getAgent().getFullName(),
                c.getQueue().getName(), c.getCustomerPhone(), c.getCallStart(),
                c.getWaitSeconds(), c.getDurationSeconds(), c.getStatus().name(),
                c.getResolvedFirstCall());
    }
}