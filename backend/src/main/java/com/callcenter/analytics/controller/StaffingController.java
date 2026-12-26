package com.callcenter.analytics.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.callcenter.analytics.dto.StaffingSlot;
import com.callcenter.analytics.service.StaffingService;

@RestController
@RequestMapping("/api/staffing")
public class StaffingController {

    private final StaffingService staffingService;

    public StaffingController(StaffingService staffingService) {
        this.staffingService = staffingService;
    }

    @GetMapping
    public List<StaffingSlot> staffing() {
        return staffingService.recommend();
    }
}