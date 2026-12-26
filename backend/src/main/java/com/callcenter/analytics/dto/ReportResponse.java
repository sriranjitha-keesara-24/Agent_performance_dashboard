package com.callcenter.analytics.dto;

import java.time.LocalDate;
import java.util.List;

public record ReportResponse(String title, LocalDate from, LocalDate to,
        List<String> columns, List<List<String>> rows) {
}