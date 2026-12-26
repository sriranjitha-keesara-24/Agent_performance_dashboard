package com.callcenter.analytics.dto;

import java.time.LocalDate;

public record GrowthPoint(LocalDate weekStart, Double score, long callsHandled) {
}