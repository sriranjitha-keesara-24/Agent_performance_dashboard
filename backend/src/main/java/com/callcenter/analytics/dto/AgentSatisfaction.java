package com.callcenter.analytics.dto;

public record AgentSatisfaction(Long agentId, String employeeCode, String fullName,
        long responses, Double avgRating, Double csatPercent, long negativeCount) {
}