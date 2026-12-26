package com.callcenter.analytics.dto;

import java.time.LocalDateTime;

public record FeedbackItem(Long id, String agentName, String queueName,
        Integer rating, String comment, LocalDateTime callStart) {
}