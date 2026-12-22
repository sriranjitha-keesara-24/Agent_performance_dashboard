package com.callcenter.analytics.controller;

import java.time.LocalDate;

import org.springframework.data.web.PagedModel;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.callcenter.analytics.dto.CallLogResponse;
import com.callcenter.analytics.entity.CallStatus;
import com.callcenter.analytics.service.CallLogService;

@RestController
@RequestMapping("/api/calls")
public class CallLogController {

    private final CallLogService service;

    public CallLogController(CallLogService service) {
        this.service = service;
    }

    @GetMapping
    public PagedModel<CallLogResponse> search(
            @RequestParam(required = false) Long agentId,
            @RequestParam(required = false) Long queueId,
            @RequestParam(required = false) CallStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return new PagedModel<>(service.search(agentId, queueId, status, from, to, page, size));
    }
}