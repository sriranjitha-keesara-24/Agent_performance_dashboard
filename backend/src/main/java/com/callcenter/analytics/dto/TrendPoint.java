package com.callcenter.analytics.dto;

public record TrendPoint(String period, long totalCalls, long answeredCalls,
        long missedCalls, double missedRate, double avgHandleTimeSeconds) {
}