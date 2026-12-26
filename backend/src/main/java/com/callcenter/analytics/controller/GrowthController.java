package com.callcenter.analytics.controller;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.callcenter.analytics.dto.GrowthPoint;
import com.callcenter.analytics.service.GrowthService;

@RestController
@RequestMapping("/api/growth")
public class GrowthController {

    private final GrowthService growthService;

    public GrowthController(GrowthService growthService) {
        this.growthService = growthService;
    }

    @GetMapping("/{agentId}")
    public List<GrowthPoint> growth(@PathVariable Long agentId) {
        return growthService.growth(agentId);
    }
}