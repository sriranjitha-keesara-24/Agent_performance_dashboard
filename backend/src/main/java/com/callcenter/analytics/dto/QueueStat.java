package com.callcenter.analytics.dto;

public record QueueStat(String queueName, long totalCalls, long answeredCalls,
        long missedCalls, double missedRate, double avgWaitSeconds,
        double avgHandleTimeSeconds) {
}