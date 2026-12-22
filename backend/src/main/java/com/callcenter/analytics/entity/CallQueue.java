package com.callcenter.analytics.entity;

import java.util.HashSet;
import java.util.Set;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.Table;

@Entity
@Table(name = "queues")
public class CallQueue {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 100)
    private String name;

    @Column(length = 255)
    private String description;

    @Column(name = "max_waiting", nullable = false)
    private int maxWaiting = 10;

    @Column(nullable = false)
    private boolean active = true;

    @ManyToMany
    @JoinTable(name = "agent_queue", joinColumns = @JoinColumn(name = "queue_id"), inverseJoinColumns = @JoinColumn(name = "agent_id"))
    private Set<Agent> agents = new HashSet<>();

    public void update(String name, String description, int maxWaiting) {
        this.name = name;
        this.description = description;
        this.maxWaiting = maxWaiting;
    }

    public void deactivate() {
        this.active = false;
    }

    public void activate() {
        this.active = true;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getDescription() {
        return description;
    }

    public int getMaxWaiting() {
        return maxWaiting;
    }

    public boolean isActive() {
        return active;
    }

    public Set<Agent> getAgents() {
        return agents;
    }
}
