package com.callcenter.analytics.service;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.callcenter.analytics.dto.AgentRequest;
import com.callcenter.analytics.entity.Agent;
import com.callcenter.analytics.repository.AgentRepository;

@Service
public class AgentService {
    private final AgentRepository agentRepository;

    public AgentService(AgentRepository agentRepository) {
        this.agentRepository = agentRepository;
    }

    public Page<Agent> findAll(String search, int page, int size) {
        return agentRepository.findByActiveTrueAndFullNameContainingIgnoreCase(
                search, PageRequest.of(page, size, Sort.by("fullName")));
    }

    public Agent findById(Long id) {
        return agentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Agent not found"));
    }

    public Agent create(AgentRequest r) {
        if (agentRepository.existsByEmployeeCode(r.employeeCode()) || agentRepository.existsByEmail(r.email())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Code or email already used");
        }
        return save(new Agent(), r);
    }

    public Agent update(Long id, AgentRequest r) {
        Agent agent = findById(id);
        if (agentRepository.existsByEmployeeCodeAndIdNot(r.employeeCode(), id)
                || agentRepository.existsByEmailAndIdNot(r.email(), id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Code or email already used");
        }
        return save(agent, r);
    }

    private Agent save(Agent agent, AgentRequest r) {
        agent.update(r.employeeCode(), r.fullName(), r.email(), r.status());
        return agentRepository.save(agent);
    }

    @Transactional
    public void delete(Long id) {
        Agent agent = findById(id);
        agentRepository.removeQueueLinks(id);
        agent.deactivate();
        agentRepository.save(agent);
    }
}
