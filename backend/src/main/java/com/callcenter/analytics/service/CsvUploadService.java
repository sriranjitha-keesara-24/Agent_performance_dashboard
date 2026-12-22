package com.callcenter.analytics.service;

import java.io.IOException;
import java.io.StringReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.callcenter.analytics.dto.RowError;
import com.callcenter.analytics.dto.UploadResult;
import com.callcenter.analytics.entity.Agent;
import com.callcenter.analytics.entity.CallLog;
import com.callcenter.analytics.entity.CallQueue;
import com.callcenter.analytics.entity.CallStatus;
import com.callcenter.analytics.repository.AgentRepository;
import com.callcenter.analytics.repository.CallLogRepository;
import com.callcenter.analytics.repository.CallQueueRepository;

@Service
public class CsvUploadService {

    private static final List<String> REQUIRED_COLUMNS = List.of(
            "call_id", "agent_code", "queue_name", "call_start",
            "wait_seconds", "duration_seconds", "status");
    private static final int MAX_ROWS = 10_000;
    private static final int MAX_ERRORS_SHOWN = 100;
    private static final int CHUNK_SIZE = 500;
    private static final DateTimeFormatter TIME_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final CallLogRepository callLogRepository;
    private final AgentRepository agentRepository;
    private final CallQueueRepository queueRepository;

    public CsvUploadService(CallLogRepository callLogRepository,
            AgentRepository agentRepository, CallQueueRepository queueRepository) {
        this.callLogRepository = callLogRepository;
        this.agentRepository = agentRepository;
        this.queueRepository = queueRepository;
    }

    @Transactional
    public UploadResult upload(MultipartFile file) {
        String content = readFile(file);

        Map<String, Agent> agents = agentRepository.findByActiveTrue().stream()
                .collect(Collectors.toMap(a -> a.getEmployeeCode().toLowerCase(), a -> a));
        Map<String, CallQueue> queues = queueRepository.findByActiveTrueOrderByNameAsc().stream()
                .collect(Collectors.toMap(q -> q.getName().toLowerCase(), q -> q));

        List<RowError> errors = new ArrayList<>();
        List<CallLog> valid = new ArrayList<>();
        Map<String, Integer> rowOfCallId = new HashMap<>();
        Set<String> seenIds = new HashSet<>();
        int total = 0;
        int invalid = 0;
        int duplicates = 0;

        CSVFormat format = CSVFormat.DEFAULT.builder()
                .setHeader()
                .setSkipHeaderRecord(true)
                .setIgnoreEmptyLines(true)
                .setIgnoreHeaderCase(true)
                .setTrim(true)
                .build();

        try (CSVParser parser = format.parse(new StringReader(content))) {
            checkHeaders(parser);

            for (CSVRecord record : parser) {
                total++;
                if (total > MAX_ROWS) {
                    throw bad("The file has more than " + MAX_ROWS + " rows. Please split it.");
                }
                int row = total + 1; // the header is row 1, like in Excel
                String callId = value(record, "call_id");

                if (!record.isConsistent()) {
                    invalid++;
                    addError(errors, row, callId, "Wrong number of columns in this row");
                    continue;
                }

                List<String> problems = new ArrayList<>();
                CallLog callLog = toCallLog(record, agents, queues, problems);
                if (!problems.isEmpty()) {
                    invalid++;
                    addError(errors, row, callId, String.join("; ", problems));
                    continue;
                }

                // MySQL ignores upper/lower case in call_id, so we compare in lower case
                String key = callId.toLowerCase();
                if (!seenIds.add(key)) {
                    duplicates++;
                    addError(errors, row, callId, "Duplicate call_id inside this file");
                    continue;
                }
                valid.add(callLog);
                rowOfCallId.put(key, row);
            }
        } catch (IOException | UncheckedIOException | IllegalArgumentException | IllegalStateException e) {
            throw bad("This is not a valid CSV file. Check the commas and quotes.");
        }

        // Duplicates that are already in the database
        List<String> ids = valid.stream().map(CallLog::getCallId).toList();
        Set<String> existing = new HashSet<>();
        for (int i = 0; i < ids.size(); i += CHUNK_SIZE) {
            callLogRepository.findExistingCallIds(ids.subList(i, Math.min(i + CHUNK_SIZE, ids.size())))
                    .forEach(id -> existing.add(id.toLowerCase()));
        }

        List<CallLog> toSave = new ArrayList<>();
        for (CallLog callLog : valid) {
            String key = callLog.getCallId().toLowerCase();
            if (existing.contains(key)) {
                duplicates++;
                addError(errors, rowOfCallId.get(key), callLog.getCallId(),
                        "Duplicate call_id already in the database");
            } else {
                toSave.add(callLog);
            }
        }
        callLogRepository.saveAll(toSave);

        errors.sort(Comparator.comparingInt(RowError::row));
        boolean truncated = (invalid + duplicates) > errors.size();
        return new UploadResult(total, toSave.size(), duplicates, invalid, errors, truncated);
    }

    private String readFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw bad("Please choose a CSV file");
        }
        String name = file.getOriginalFilename();
        if (name == null || !name.toLowerCase().endsWith(".csv")) {
            throw bad("Only .csv files are allowed");
        }
        try {
            String text = new String(file.getBytes(), StandardCharsets.UTF_8);
            // Excel adds an invisible mark at the start of UTF-8 files
            return text.startsWith("\uFEFF") ? text.substring(1) : text;
        } catch (IOException e) {
            throw bad("Could not read the file");
        }
    }

    private void checkHeaders(CSVParser parser) {
        Set<String> headers = parser.getHeaderNames().stream()
                .map(h -> h.trim().toLowerCase())
                .collect(Collectors.toSet());
        List<String> missing = REQUIRED_COLUMNS.stream()
                .filter(c -> !headers.contains(c))
                .toList();
        if (!missing.isEmpty()) {
            throw bad("Missing required columns: " + String.join(", ", missing));
        }
    }

    private CallLog toCallLog(CSVRecord r, Map<String, Agent> agents,
            Map<String, CallQueue> queues, List<String> problems) {

        String callId = value(r, "call_id");
        if (callId.isEmpty()) {
            problems.add("call_id is missing");
        } else if (callId.length() > 50) {
            problems.add("call_id is longer than 50 characters");
        }

        CallQueue queue = null;
        String queueName = value(r, "queue_name");
        if (queueName.isEmpty()) {
            problems.add("queue_name is missing");
        } else {
            queue = queues.get(queueName.toLowerCase());
            if (queue == null) {
                problems.add("queue '" + queueName + "' not found or inactive");
            }
        }

        CallStatus status = null;
        String statusText = value(r, "status");
        if (statusText.isEmpty()) {
            problems.add("status is missing");
        } else {
            try {
                status = CallStatus.valueOf(statusText.toUpperCase());
            } catch (IllegalArgumentException e) {
                problems.add("status must be ANSWERED or MISSED");
            }
        }

        Agent agent = null;
        String agentCode = value(r, "agent_code");
        if (!agentCode.isEmpty()) {
            agent = agents.get(agentCode.toLowerCase());
            if (agent == null) {
                problems.add("agent '" + agentCode + "' not found or inactive");
            }
        } else if (status == CallStatus.ANSWERED) {
            problems.add("agent_code is required for answered calls");
        }

        LocalDateTime start = null;
        String startText = value(r, "call_start");
        if (startText.isEmpty()) {
            problems.add("call_start is missing");
        } else {
            try {
                start = LocalDateTime.parse(startText.replace('T', ' '), TIME_FORMAT);
                if (start.isAfter(LocalDateTime.now())) {
                    problems.add("call_start is in the future");
                }
            } catch (DateTimeParseException e) {
                problems.add("call_start must look like 2026-12-22 14:30:00");
            }
        }

        Integer wait = seconds(r, "wait_seconds", problems);
        Integer duration = seconds(r, "duration_seconds", problems);

        String phone = value(r, "customer_phone");
        if (phone.length() > 20) {
            problems.add("customer_phone is longer than 20 characters");
        }

        Boolean resolved = null;
        String resolvedText = value(r, "resolved_first_call").toLowerCase();
        if (!resolvedText.isEmpty()) {
            switch (resolvedText) {
                case "true", "yes", "y", "1" -> resolved = true;
                case "false", "no", "n", "0" -> resolved = false;
                default -> problems.add("resolved_first_call must be true or false");
            }
        }

        if (!problems.isEmpty()) {
            return null;
        }
        return new CallLog(callId, agent, queue, phone.isEmpty() ? null : phone,
                start, wait, duration, status, resolved);
    }

    private Integer seconds(CSVRecord r, String column, List<String> problems) {
        String text = value(r, column);
        if (text.isEmpty()) {
            problems.add(column + " is missing");
            return null;
        }
        try {
            int number = Integer.parseInt(text);
            if (number < 0) {
                problems.add(column + " cannot be negative");
                return null;
            }
            return number;
        } catch (NumberFormatException e) {
            problems.add(column + " must be a whole number");
            return null;
        }
    }

    private String value(CSVRecord r, String column) {
        return r.isSet(column) ? r.get(column).trim() : "";
    }

    private void addError(List<RowError> errors, int row, String callId, String message) {
        if (errors.size() < MAX_ERRORS_SHOWN) {
            errors.add(new RowError(row, callId, message));
        }
    }

    private ResponseStatusException bad(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}