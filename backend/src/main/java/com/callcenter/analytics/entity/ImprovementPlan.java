package com.callcenter.analytics.entity;

import java.time.LocalDate;
import java.time.LocalDateTime;

import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import jakarta.persistence.*;

@Entity
@Table(name = "improvement_plans")
public class ImprovementPlan {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "agent_id")
    private Agent agent;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "focus_area", nullable = false, length = 40)
    private FocusArea focusArea;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(name = "training_plan", nullable = false, length = 1000)
    private String trainingPlan;

    @Column(name = "baseline_score", nullable = false)
    private double baselineScore;

    @Column(name = "target_score", nullable = false)
    private double targetScore;

    @Column(name = "final_score")
    private Double finalScore;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 15)
    private PlanStatus status = PlanStatus.ACTIVE;

    @Column(length = 500)
    private String notes;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    protected ImprovementPlan() {
    }

    public ImprovementPlan(Agent agent, FocusArea focusArea, String title, String trainingPlan,
            double baselineScore, double targetScore, LocalDate startDate, LocalDate dueDate) {
        this.agent = agent;
        this.focusArea = focusArea;
        this.title = title;
        this.trainingPlan = trainingPlan;
        this.baselineScore = baselineScore;
        this.targetScore = targetScore;
        this.startDate = startDate;
        this.dueDate = dueDate;
    }

    public void complete(Double finalScore, String notes) {
        this.status = PlanStatus.COMPLETED;
        this.finalScore = finalScore;
        this.notes = notes;
        this.completedAt = LocalDateTime.now();
    }

    public void cancel(String notes) {
        this.status = PlanStatus.CANCELLED;
        this.notes = notes;
        this.completedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public Agent getAgent() {
        return agent;
    }

    public FocusArea getFocusArea() {
        return focusArea;
    }

    public String getTitle() {
        return title;
    }

    public String getTrainingPlan() {
        return trainingPlan;
    }

    public double getBaselineScore() {
        return baselineScore;
    }

    public double getTargetScore() {
        return targetScore;
    }

    public Double getFinalScore() {
        return finalScore;
    }

    public LocalDate getStartDate() {
        return startDate;
    }

    public LocalDate getDueDate() {
        return dueDate;
    }

    public PlanStatus getStatus() {
        return status;
    }

    public String getNotes() {
        return notes;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }
}