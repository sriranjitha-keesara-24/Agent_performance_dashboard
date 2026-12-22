package com.callcenter.analytics.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.callcenter.analytics.dto.AssignAgentsRequest;
import com.callcenter.analytics.dto.QueueRequest;
import com.callcenter.analytics.dto.QueueResponse;
import com.callcenter.analytics.service.QueueService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/queues")
public class QueueController {
    private final QueueService service;

    public QueueController(QueueService service) {
        this.service = service;
    }

    @GetMapping
    public List<QueueResponse> findAll() {
        return service.findAll();
    }

    @GetMapping("/{id}")
    public QueueResponse findOne(@PathVariable Long id) {
        return service.findOne(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public QueueResponse create(@Valid @RequestBody QueueRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public QueueResponse update(@PathVariable Long id, @Valid @RequestBody QueueRequest request) {
        return service.update(id, request);
    }

    @PutMapping("/{id}/agents")
    public QueueResponse assignAgents(@PathVariable Long id,
            @Valid @RequestBody AssignAgentsRequest request) {
        return service.assignAgents(id, request.agentIds());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deactivate(@PathVariable Long id) {
        service.deactivate(id);
    }

    @GetMapping("/inactive")
    public List<QueueResponse> findInactive() {
        return service.findInactive();
    }

    @PutMapping("/{id}/activate")
    public QueueResponse reactivate(@PathVariable Long id) {
        return service.reactivate(id);
    }

}
