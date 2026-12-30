package com.callcenter.analytics.controller;

import java.security.Principal;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.callcenter.analytics.dto.PasswordChangeRequest;
import com.callcenter.analytics.dto.ProfileResponse;
import com.callcenter.analytics.dto.ProfileUpdateRequest;
import com.callcenter.analytics.service.SettingsService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {

    private final SettingsService settingsService;

    public SettingsController(SettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping
    public ProfileResponse profile(Principal principal) {
        return settingsService.profile(principal.getName());
    }

    @PutMapping("/profile")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void updateName(Principal principal, @RequestBody ProfileUpdateRequest request) {
        settingsService.updateName(principal.getName(), request.fullName());
    }

    @PutMapping("/password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(Principal principal, @Valid @RequestBody PasswordChangeRequest request) {
        settingsService.changePassword(principal.getName(), request);
    }
}