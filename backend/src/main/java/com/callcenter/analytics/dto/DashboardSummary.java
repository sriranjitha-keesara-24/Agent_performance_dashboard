package com.callcenter.analytics.dto;

import java.util.Map;

public record DashboardSummary(long totalCalls, long answeredCalls, long missedCalls,
        double missedRate, double avgHandleTimeSeconds, double avgWaitSeconds,
        double firstCallResolutionRate, Map<String, Long> agentsByStatus) {
}