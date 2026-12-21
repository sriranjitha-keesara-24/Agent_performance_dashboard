package com.callcenter.analytics.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.callcenter.analytics.dto.RegisterResponse;
import com.callcenter.analytics.repository.UserRepository;

@Service
public class UserService {
    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public List<RegisterResponse> findAll() {
        return userRepository.findAll().stream()
                .map(u -> new RegisterResponse(u.getId(), u.getFullName(),
                        u.getEmail(), u.getRole().name()))
                .toList();
    }
}
