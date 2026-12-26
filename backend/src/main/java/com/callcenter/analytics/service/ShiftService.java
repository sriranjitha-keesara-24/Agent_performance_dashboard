package com.callcenter.analytics.service;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.callcenter.analytics.dto.ShiftRequest;
import com.callcenter.analytics.dto.ShiftResponse;
import com.callcenter.analytics.entity.Shift;
import com.callcenter.analytics.repository.ShiftRepository;

@Service
public class ShiftService {

    private final ShiftRepository shiftRepository;

    public ShiftService(ShiftRepository shiftRepository) {
        this.shiftRepository = shiftRepository;
    }

    @Transactional(readOnly = true)
    public List<ShiftResponse> list() {
        return shiftRepository.findForActiveAgents().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ShiftResponse create(ShiftRequest r) {
        if (r.agentId() == null || r.dayOfWeek() == null || r.startHour() < 0 || r.endHour() > 24
                || r.breakHour() < r.startHour() || r.breakHour() >= r.endHour()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Check the hours. The break must be inside the shift.");
        }
        if (shiftRepository.existsByAgentIdAndDayOfWeek(r.agentId(), r.dayOfWeek())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Shift already exists");
        }
        Shift saved = shiftRepository.save(new Shift(r.agentId(), r.dayOfWeek(),
                r.startHour(), r.endHour(), r.breakHour()));
        return toResponse(saved);
    }

    @Transactional
    public void delete(Long id) {
        shiftRepository.deleteById(id);
    }

    private ShiftResponse toResponse(Shift s) {
        return new ShiftResponse(s.getId(), s.getAgentId(), s.getDayOfWeek(),
                s.getStartHour(), s.getEndHour(), s.getBreakHour());
    }
}