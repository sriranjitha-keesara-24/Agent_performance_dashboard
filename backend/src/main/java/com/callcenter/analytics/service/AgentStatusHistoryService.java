package com.callcenter.analytics.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.callcenter.analytics.entity.AgentStatus;
import com.callcenter.analytics.entity.AgentStatusHistory;
import com.callcenter.analytics.repository.AgentStatusHistoryRepository;

@Service
public class AgentStatusHistoryService {

    private final AgentStatusHistoryRepository repository;

    public AgentStatusHistoryService(AgentStatusHistoryRepository repository) {
        this.repository = repository;
    }

    public List<AgentStatusHistory> history(Long agentId) {
        return repository.findTop50ByAgentIdOrderByIdDesc(agentId);
    }

    @Transactional
    public void changeStatus(Long agentId, AgentStatus status) {
        if (repository.updateStatus(agentId, status.name()) == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Agent not found");
        }
    }
}