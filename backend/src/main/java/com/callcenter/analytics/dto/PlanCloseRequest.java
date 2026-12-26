package com.callcenter.analytics.dto;

import jakarta.validation.constraints.Size;

public record PlanCloseRequest(@Size(max = 500) String notes) {
}