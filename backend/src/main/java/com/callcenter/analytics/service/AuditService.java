package com.callcenter.analytics.service;

import java.util.List;

import org.springframework.stereotype.Service;

import com.callcenter.analytics.entity.AuditLog;
import com.callcenter.analytics.repository.AuditLogRepository;

@Service
public class AuditService {

    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) {
        this.repository = repository;
    }

    public void record(String username, String action, String path) {
        repository.save(new AuditLog(username, action, path));
    }

    public List<AuditLog> latest() {
        return repository.findTop100ByOrderByIdDesc();
    }
}