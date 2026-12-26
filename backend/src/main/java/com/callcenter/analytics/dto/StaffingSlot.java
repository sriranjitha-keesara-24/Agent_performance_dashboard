package com.callcenter.analytics.dto;

public record StaffingSlot(String day, int hour, double avgCalls,
        long requiredAgents, long activeAgents, String status) {
}