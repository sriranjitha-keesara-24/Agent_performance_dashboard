package com.callcenter.analytics.controller;

import org.springframework.data.web.PagedModel;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import com.callcenter.analytics.dto.AgentRequest;
import com.callcenter.analytics.entity.Agent;
import com.callcenter.analytics.service.AgentService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/agents")
public class AgentController {

    private final AgentService service;

    public AgentController(AgentService service) {
        this.service = service;
    }

    @GetMapping
    public PagedModel<Agent> findAll(@RequestParam(defaultValue = "") String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return new PagedModel<>(service.findAll(search, page, size));
    }

    @GetMapping("/{id}")
    public Agent findById(@PathVariable Long id) {
        return service.findById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Agent create(@Valid @RequestBody AgentRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public Agent update(@PathVariable Long id, @Valid @RequestBody AgentRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}