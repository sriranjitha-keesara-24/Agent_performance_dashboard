package com.callcenter.analytics.dto;

import java.time.LocalDateTime;

public record AlertResponse(Long id, String type, String severity, String title,
        String message, Long agentId, Long queueId, String status,
        LocalDateTime createdAt, LocalDateTime resolvedAt) {
}