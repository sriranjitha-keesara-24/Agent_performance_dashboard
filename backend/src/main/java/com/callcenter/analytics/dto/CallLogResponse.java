package com.callcenter.analytics.dto;

import java.time.LocalDateTime;

public record CallLogResponse(Long id, String callId, String agentName, String queueName,
        String customerPhone, LocalDateTime callStart, int waitSeconds,
        int durationSeconds, String status, Boolean resolvedFirstCall) {
}