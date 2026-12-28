package com.callcenter.analytics.service;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.callcenter.analytics.dto.PasswordChangeRequest;
import com.callcenter.analytics.dto.ProfileResponse;

@Service
public class SettingsService {

    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;

    public SettingsService(JdbcTemplate jdbc, PasswordEncoder passwordEncoder) {
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
    }

    public ProfileResponse profile(String email) {
        return jdbc.queryForObject(
                "SELECT full_name, email, role FROM users WHERE email = ?",
                (rs, i) -> new ProfileResponse(rs.getString("full_name"),
                        rs.getString("email"), rs.getString("role")),
                email);
    }

    @Transactional
    public void updateName(String email, String fullName) {
        if (fullName == null || fullName.isBlank() || fullName.length() > 100) {
            throw bad("Enter a name of up to 100 characters");
        }
        jdbc.update("UPDATE users SET full_name = ? WHERE email = ?", fullName.trim(), email);
    }

    @Transactional
    public void changePassword(String email, PasswordChangeRequest request) {
        String next = request.newPassword();
        if (next == null || next.length() < 8 || next.length() > 64) {
            throw bad("New password must be 8 to 64 characters");
        }
        String hash = jdbc.queryForObject(
                "SELECT password_hash FROM users WHERE email = ?", String.class, email);
        if (request.currentPassword() == null
                || !passwordEncoder.matches(request.currentPassword(), hash)) {
            throw bad("Current password is wrong");
        }
        jdbc.update("UPDATE users SET password_hash = ? WHERE email = ?",
                passwordEncoder.encode(next), email);
    }

    private ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}