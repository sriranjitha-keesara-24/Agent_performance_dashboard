package com.callcenter.analytics.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.callcenter.analytics.entity.AuditLog;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    List<AuditLog> findTop100ByOrderByIdDesc();
}