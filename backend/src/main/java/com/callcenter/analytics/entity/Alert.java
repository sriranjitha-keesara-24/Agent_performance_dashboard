package com.callcenter.analytics.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;

@Entity
@Table(name = "alerts")
public class Alert {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "alert_key", nullable = false, length = 100)
    private String alertKey;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "alert_type", nullable = false, length = 40)
    private AlertType type;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 10)
    private AlertSeverity severity;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(nullable = false, length = 500)
    private String message;

    @Column(name = "agent_id")
    private Long agentId;

    @Column(name = "queue_id")
    private Long queueId;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 15)
    private AlertStatus status = AlertStatus.OPEN;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    protected Alert() {
    }

    public Alert(String alertKey, AlertType type, AlertSeverity severity, String title,
            String message, Long agentId, Long queueId) {
        this.alertKey = alertKey;
        this.type = type;
        this.severity = severity;
        this.title = title;
        this.message = message;
        this.agentId = agentId;
        this.queueId = queueId;
    }

    public void refresh(AlertSeverity severity, String title, String message) {
        this.severity = severity;
        this.title = title;
        this.message = message;
    }

    public void acknowledge() {
        if (status == AlertStatus.OPEN) {
            status = AlertStatus.ACKNOWLEDGED;
        }
    }

    public void resolve() {
        status = AlertStatus.RESOLVED;
        resolvedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public String getAlertKey() {
        return alertKey;
    }

    public AlertType getType() {
        return type;
    }

    public AlertSeverity getSeverity() {
        return severity;
    }

    public String getTitle() {
        return title;
    }

    public String getMessage() {
        return message;
    }

    public Long getAgentId() {
        return agentId;
    }

    public Long getQueueId() {
        return queueId;
    }

    public AlertStatus getStatus() {
        return status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getResolvedAt() {
        return resolvedAt;
    }
}