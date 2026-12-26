package com.callcenter.analytics.repository;

import java.util.Collection;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.callcenter.analytics.entity.Alert;
import com.callcenter.analytics.entity.AlertStatus;

public interface AlertRepository extends JpaRepository<Alert, Long> {

    List<Alert> findByStatusIn(Collection<AlertStatus> statuses);

    Page<Alert> findByStatusInOrderByCreatedAtDesc(Collection<AlertStatus> statuses, Pageable pageable);

    long countByStatus(AlertStatus status);
}
