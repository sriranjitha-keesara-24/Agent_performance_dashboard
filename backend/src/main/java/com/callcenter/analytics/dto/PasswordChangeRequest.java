package com.callcenter.analytics.dto;

public record PasswordChangeRequest(String currentPassword, String newPassword) {
}