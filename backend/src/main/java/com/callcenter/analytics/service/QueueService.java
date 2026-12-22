package com.callcenter.analytics.service;

import java.util.Comparator;
import java.util.HashSet;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.callcenter.analytics.dto.AgentSummary;
import com.callcenter.analytics.dto.QueueRequest;
import com.callcenter.analytics.dto.QueueResponse;
import com.callcenter.analytics.entity.Agent;
import com.callcenter.analytics.entity.CallQueue;
import com.callcenter.analytics.repository.AgentRepository;
import com.callcenter.analytics.repository.CallQueueRepository;

@Service
public class QueueService {

    private final CallQueueRepository queueRepository;
    private final AgentRepository agentRepository;

    public QueueService(CallQueueRepository queueRepository, AgentRepository agentRepository) {
        this.queueRepository = queueRepository;
        this.agentRepository = agentRepository;
    }

    @Transactional(readOnly = true)
    public List<QueueResponse> findAll() {
        return queueRepository.findByActiveTrueOrderByNameAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public QueueResponse findOne(Long id) {
        return toResponse(findActive(id));
    }

    @Transactional
    public QueueResponse create(QueueRequest r) {
        if (queueRepository.existsByName(r.name())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Queue name already used");
        }
        CallQueue queue = new CallQueue();
        queue.update(r.name(), r.description(), r.maxWaiting());
        if (r.agentIds() != null) {
            applyAgents(queue, r.agentIds());
        }
        return toResponse(queueRepository.save(queue));
    }

    @Transactional
    public QueueResponse update(Long id, QueueRequest r) {
        CallQueue queue = findActive(id);
        if (queueRepository.existsByNameAndIdNot(r.name(), id)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Queue name already used");
        }
        queue.update(r.name(), r.description(), r.maxWaiting());
        if (r.agentIds() != null) {
            applyAgents(queue, r.agentIds());
        }
        return toResponse(queueRepository.save(queue));
    }

    @Transactional
    public QueueResponse assignAgents(Long id, List<Long> agentIds) {
        CallQueue queue = findActive(id);
        applyAgents(queue, agentIds);
        return toResponse(queueRepository.save(queue));
    }

    @Transactional
    public void deactivate(Long id) {
        CallQueue queue = findActive(id);
        queue.deactivate();
        queueRepository.save(queue);
    }

    private void applyAgents(CallQueue queue, List<Long> agentIds) {
        List<Agent> found = agentRepository.findAllById(agentIds);
        if (found.size() != new HashSet<>(agentIds).size()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Some agents were not found");
        }
        if (found.stream().anyMatch(a -> !a.isActive())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cannot assign an inactive agent");
        }
        queue.getAgents().clear();
        queue.getAgents().addAll(found);
    }

    private CallQueue findActive(Long id) {
        return queueRepository.findById(id)
                .filter(CallQueue::isActive)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Queue not found"));
    }

    private QueueResponse toResponse(CallQueue q) {
        List<AgentSummary> agents = q.getAgents().stream()
                .filter(Agent::isActive)
                .sorted(Comparator.comparing(Agent::getFullName))
                .map(a -> new AgentSummary(a.getId(), a.getEmployeeCode(), a.getFullName()))
                .toList();
        return new QueueResponse(q.getId(), q.getName(), q.getDescription(), q.getMaxWaiting(), agents);
    }

    @Transactional(readOnly = true)
    public List<QueueResponse> findInactive() {
        return queueRepository.findByActiveFalseOrderByNameAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public QueueResponse reactivate(Long id) {
        CallQueue queue = queueRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Queue not found"));
        queue.activate();
        return toResponse(queueRepository.save(queue));
    }
}