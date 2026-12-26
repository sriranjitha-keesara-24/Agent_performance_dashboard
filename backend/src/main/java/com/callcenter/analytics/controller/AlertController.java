package com.callcenter.analytics.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.callcenter.analytics.dto.AlertCount;
import com.callcenter.analytics.dto.AlertResponse;
import com.callcenter.analytics.dto.EvaluationResult;
import com.callcenter.analytics.entity.AlertStatus;
import com.callcenter.analytics.service.AlertService;

@RestController
@RequestMapping("/api/alerts")
public class AlertController {

    private final AlertService service;

    public AlertController(AlertService service) {
        this.service = service;
    }

    @GetMapping
    public List<AlertResponse> list(@RequestParam(required = false) AlertStatus status) {
        return service.list(status);
    }

    @GetMapping("/count")
    public AlertCount count() {
        return service.count();
    }

    @PostMapping("/evaluate")
    public EvaluationResult evaluate() {
        return service.evaluate();
    }

    @PutMapping("/{id}/acknowledge")
    public AlertResponse acknowledge(@PathVariable Long id) {
        return service.acknowledge(id);
    }
}