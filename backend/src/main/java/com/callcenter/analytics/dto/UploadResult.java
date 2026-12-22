package com.callcenter.analytics.dto;

import java.util.List;

public record UploadResult(
        int totalRows, int savedRows, int duplicateRows,
        int invalidRows, List<RowError> errors, boolean errorsTruncated) {
}