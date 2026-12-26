package com.callcenter.analytics.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.callcenter.analytics.entity.AgentStatus;
import com.callcenter.analytics.entity.AgentStatusHistory;
import com.callcenter.analytics.service.AgentStatusHistoryService;

@RestController
@RequestMapping("/api/agents")

public class AgentStatusHistoryController {

    private final AgentStatusHistoryService service;

    public AgentStatusHistoryController(AgentStatusHistoryService service) {
        this.service = service;
    }

    @GetMapping("/{id}/status-history")
    public List<AgentStatusHistory> history(@PathVariable Long id) {
        return service.history(id);
    }

    @PutMapping("/{id}/status")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changeStatus(@PathVariable Long id, @RequestParam AgentStatus value) {
        service.changeStatus(id, value);
    }
}