package com.callcenter.analytics.dto;

public record QualityCheck(String name, long issues, double percent) {
}