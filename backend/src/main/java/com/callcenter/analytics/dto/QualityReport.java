package com.callcenter.analytics.dto;

import java.util.List;

public record QualityReport(long totalRecords, List<QualityCheck> checks) {
}