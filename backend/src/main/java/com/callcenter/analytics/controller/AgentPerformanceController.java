package com.callcenter.analytics.controller;

import java.time.LocalDate;
import java.util.List;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.callcenter.analytics.dto.AgentPerformance;
import com.callcenter.analytics.service.AgentPerformanceService;

@RestController
@RequestMapping("/api/performance")
public class AgentPerformanceController {

    private final AgentPerformanceService service;

    public AgentPerformanceController(AgentPerformanceService service) {
        this.service = service;
    }

    @GetMapping("/agents")
    public List<AgentPerformance> agents(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        return service.performance(from, to);
    }
}