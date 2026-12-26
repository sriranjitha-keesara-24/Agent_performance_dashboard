package com.callcenter.analytics.dto;

public record ImprovementCandidate(Long agentId, String employeeCode, String fullName,
        double score, String trend, Double scoreChange, String suggestedFocus, String reason) {
}