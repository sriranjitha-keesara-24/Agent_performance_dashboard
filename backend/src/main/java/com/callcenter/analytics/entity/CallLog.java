package com.callcenter.analytics.entity;

import java.time.LocalDateTime;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "call_logs")
public class CallLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "call_id", nullable = false, unique = true, length = 50)
    private String callId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "agent_id")
    private Agent agent;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "queue_id")
    private CallQueue queue;

    @Column(name = "customer_phone", length = 20)
    private String customerPhone;

    @Column(name = "call_start", nullable = false)
    private LocalDateTime callStart;

    @Column(name = "wait_seconds", nullable = false)
    private int waitSeconds;

    @Column(name = "duration_seconds", nullable = false)
    private int durationSeconds;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    private CallStatus status;

    @Column(name = "resolved_first_call")
    private Boolean resolvedFirstCall;

    protected CallLog() {
    }

    public CallLog(String callId, Agent agent, CallQueue queue, String customerPhone,
            LocalDateTime callStart, int waitSeconds, int durationSeconds,
            CallStatus status, Boolean resolvedFirstCall) {
        this.callId = callId;
        this.agent = agent;
        this.queue = queue;
        this.customerPhone = customerPhone;
        this.callStart = callStart;
        this.waitSeconds = waitSeconds;
        this.durationSeconds = durationSeconds;
        this.status = status;
        this.resolvedFirstCall = resolvedFirstCall;
    }

    public Long getId() {
        return id;
    }

    public String getCallId() {
        return callId;
    }

    public Agent getAgent() {
        return agent;
    }

    public CallQueue getQueue() {
        return queue;
    }

    public String getCustomerPhone() {
        return customerPhone;
    }

    public LocalDateTime getCallStart() {
        return callStart;
    }

    public int getWaitSeconds() {
        return waitSeconds;
    }

    public int getDurationSeconds() {
        return durationSeconds;
    }

    public CallStatus getStatus() {
        return status;
    }

    public Boolean getResolvedFirstCall() {
        return resolvedFirstCall;
    }
}
