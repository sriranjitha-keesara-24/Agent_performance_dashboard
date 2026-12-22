package com.callcenter.analytics.dto;

import java.util.List;

import jakarta.validation.constraints.NotNull;

public record AssignAgentsRequest(
    @NotNull List<Long> agentIds) {

}
