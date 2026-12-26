package com.callcenter.analytics.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record PlanResponse(Long id, Long agentId, String agentName, String employeeCode,
        String focusArea, String title, String trainingPlan, double baselineScore,
        double targetScore, Double currentScore, Double scoreChange, Double progressPercent,
        String progressStatus, LocalDate startDate, LocalDate dueDate, long daysLeft,
        boolean overdue, String status, String notes, LocalDateTime completedAt) {
}