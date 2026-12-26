package com.callcenter.analytics.dto;

import java.time.DayOfWeek;

public record ShiftRequest(Long agentId, DayOfWeek dayOfWeek,
        int startHour, int endHour, int breakHour) {
}