package com.callcenter.analytics.dto;

import java.util.List;

public record QueueResponse(Long id, String name, String description,
        int maxWaiting, List<AgentSummary> agents) {

}
