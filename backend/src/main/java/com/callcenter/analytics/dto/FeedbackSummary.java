package com.callcenter.analytics.dto;

import java.util.Map;

public record FeedbackSummary(long responses, double avgRating, double csatPercent,
        long positive, long neutral, long negative, double responseRate,
        Map<Integer, Long> distribution) {
}