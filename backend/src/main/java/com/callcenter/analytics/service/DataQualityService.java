package com.callcenter.analytics.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.callcenter.analytics.dto.QualityCheck;
import com.callcenter.analytics.dto.QualityReport;
import com.callcenter.analytics.repository.CallLogRepository;

@Service
public class DataQualityService {

    private final CallLogRepository callLogRepository;

    public DataQualityService(CallLogRepository callLogRepository) {
        this.callLogRepository = callLogRepository;
    }

    @Transactional(readOnly = true)
    public QualityReport report() {
        CallLogRepository.QualityRow row = callLogRepository.quality();
        long total = row.getTotal();

        return new QualityReport(total, List.of(
                check("Answered calls with zero duration", row.getZeroDuration(), total),
                check("Missed calls with a duration", row.getMissedWithDuration(), total),
                check("Calls longer than 1 hour", row.getVeryLong(), total),
                check("Calls dated in the future", row.getFutureCalls(), total),
                check("Answered calls without resolution data", row.getNoResolution(), total),
                check("Possible duplicates (same agent and time)", row.getDuplicates(), total)));
    }

    private QualityCheck check(String name, long issues, long total) {
        double percent = total == 0 ? 0 : Math.round(issues * 1000.0 / total) / 10.0;
        return new QualityCheck(name, issues, percent);
    }
}