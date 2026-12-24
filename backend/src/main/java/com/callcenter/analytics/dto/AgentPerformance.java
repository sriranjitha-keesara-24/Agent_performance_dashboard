package com.callcenter.analytics.dto;

public record AgentPerformance(Long agentId, String employeeCode, String fullName,
        long callsHandled, long missedCalls, double avgHandleTimeSeconds,
        double avgWaitSeconds, Double firstCallResolutionRate, Double score,
        Integer rank, Double previousScore, Double scoreChange, String trend,
        String insight) {
}