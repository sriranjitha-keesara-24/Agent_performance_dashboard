package com.callcenter.analytics.dto;

import java.time.LocalDate;

import com.callcenter.analytics.entity.FocusArea;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record PlanRequest(
        @NotNull Long agentId,
        @NotNull FocusArea focusArea,
        @NotBlank @Size(max = 150) String title,
        @NotBlank @Size(max = 1000) String trainingPlan,
        @NotNull @DecimalMin("1") @DecimalMax("100") Double targetScore,
        @NotNull LocalDate dueDate) {
}