package com.callcenter.analytics.dto;

public record Anomaly(String subject, String when, String type, String message) {
}