package com.callcenter.analytics.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.callcenter.analytics.dto.ImprovementCandidate;
import com.callcenter.analytics.dto.PlanCloseRequest;
import com.callcenter.analytics.dto.PlanRequest;
import com.callcenter.analytics.dto.PlanResponse;
import com.callcenter.analytics.entity.PlanStatus;
import com.callcenter.analytics.service.ImprovementService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/improvement")
public class ImprovementController {

    private final ImprovementService service;

    public ImprovementController(ImprovementService service) {
        this.service = service;
    }

    @GetMapping("/candidates")
    public List<ImprovementCandidate> candidates(@RequestParam(defaultValue = "70") double threshold) {
        return service.candidates(threshold);
    }

    @GetMapping("/plans")
    public List<PlanResponse> plans(@RequestParam(required = false) PlanStatus status) {
        return service.list(status);
    }

    @PostMapping("/plans")
    @ResponseStatus(HttpStatus.CREATED)
    public PlanResponse create(@Valid @RequestBody PlanRequest request) {
        return service.create(request);
    }

    @PutMapping("/plans/{id}/complete")
    public PlanResponse complete(@PathVariable Long id,
            @Valid @RequestBody(required = false) PlanCloseRequest request) {
        return service.complete(id, request == null ? null : request.notes());
    }

    @PutMapping("/plans/{id}/cancel")
    public PlanResponse cancel(@PathVariable Long id,
            @Valid @RequestBody(required = false) PlanCloseRequest request) {
        return service.cancel(id, request == null ? null : request.notes());
    }
}