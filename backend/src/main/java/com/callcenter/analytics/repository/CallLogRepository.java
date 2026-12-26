package com.callcenter.analytics.repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.callcenter.analytics.entity.CallLog;
import com.callcenter.analytics.entity.CallStatus;

public interface CallLogRepository extends JpaRepository<CallLog, Long> {

  @Query("""
      SELECT c FROM CallLog c
      WHERE (:agentId IS NULL OR c.agent.id = :agentId)
        AND (:queueId IS NULL OR c.queue.id = :queueId)
        AND (:status IS NULL OR c.status = :status)
        AND c.callStart >= :fromTime
        AND c.callStart < :toTime
      """)

  Page<CallLog> search(@Param("agentId") Long agentId,
      @Param("queueId") Long queueId,
      @Param("status") CallStatus status,
      @Param("fromTime") LocalDateTime fromTime,
      @Param("toTime") LocalDateTime toTime,
      Pageable pageable);

  @Query("SELECT c.callId FROM CallLog c WHERE c.callId IN :ids")
  List<String> findExistingCallIds(@Param("ids") Collection<String> ids);

  interface SummaryRow {
    Long getTotalCalls();

    Long getAnsweredCalls();

    Long getMissedCalls();

    Double getAvgHandleSeconds();

    Double getAvgWaitSeconds();

    Long getResolvedCalls();

    Long getResolvedKnown();
  }

  interface DailyRow {
    String getBucket();

    Long getTotalCalls();

    Long getAnsweredCalls();

    Long getMissedCalls();

    Long getHandleSecondsSum();
  }

  interface QueueRow {
    String getQueueName();

    Long getTotalCalls();

    Long getAnsweredCalls();

    Long getMissedCalls();

    Double getAvgWaitSeconds();

    Double getAvgHandleSeconds();
  }

  @Query(value = """
      SELECT COUNT(*) AS totalCalls,
             COUNT(CASE WHEN status = 'ANSWERED' THEN 1 END) AS answeredCalls,
             COUNT(CASE WHEN status = 'MISSED' THEN 1 END) AS missedCalls,
             AVG(CASE WHEN status = 'ANSWERED' THEN duration_seconds END) AS avgHandleSeconds,
             AVG(wait_seconds) AS avgWaitSeconds,
             COUNT(CASE WHEN resolved_first_call = TRUE THEN 1 END) AS resolvedCalls,
             COUNT(resolved_first_call) AS resolvedKnown
      FROM call_logs
      WHERE call_start >= :fromTime AND call_start < :toTime
      """, nativeQuery = true)
  SummaryRow summary(@Param("fromTime") LocalDateTime fromTime,
      @Param("toTime") LocalDateTime toTime);

  @Query(value = """
      SELECT DATE_FORMAT(call_start, '%Y-%m-%d') AS bucket,
             COUNT(*) AS totalCalls,
             COUNT(CASE WHEN status = 'ANSWERED' THEN 1 END) AS answeredCalls,
             COUNT(CASE WHEN status = 'MISSED' THEN 1 END) AS missedCalls,
             COALESCE(SUM(CASE WHEN status = 'ANSWERED' THEN duration_seconds END), 0) AS handleSecondsSum
      FROM call_logs
      WHERE call_start >= :fromTime AND call_start < :toTime
      GROUP BY DATE_FORMAT(call_start, '%Y-%m-%d')
      ORDER BY bucket
      """, nativeQuery = true)
  List<DailyRow> dailyTrend(@Param("fromTime") LocalDateTime fromTime,
      @Param("toTime") LocalDateTime toTime);

  @Query(value = """
      SELECT q.name AS queueName,
             COUNT(*) AS totalCalls,
             COUNT(CASE WHEN c.status = 'ANSWERED' THEN 1 END) AS answeredCalls,
             COUNT(CASE WHEN c.status = 'MISSED' THEN 1 END) AS missedCalls,
             AVG(c.wait_seconds) AS avgWaitSeconds,
             AVG(CASE WHEN c.status = 'ANSWERED' THEN c.duration_seconds END) AS avgHandleSeconds
      FROM call_logs c
      JOIN queues q ON q.id = c.queue_id
      WHERE c.call_start >= :fromTime AND c.call_start < :toTime
      GROUP BY q.id, q.name
      ORDER BY q.name
      """, nativeQuery = true)
  List<QueueRow> queueStats(@Param("fromTime") LocalDateTime fromTime,
      @Param("toTime") LocalDateTime toTime);

  interface AgentRow {
    Long getAgentId();

    String getEmployeeCode();

    String getFullName();

    Long getAnsweredCalls();

    Long getMissedCalls();

    Long getHandleSecondsSum();

    Long getWaitSecondsSum();

    Long getResolvedCalls();

    Long getResolvedKnown();
  }

  @Query(value = """
      SELECT a.id AS agentId, a.employee_code AS employeeCode, a.full_name AS fullName,
             COUNT(CASE WHEN c.status = 'ANSWERED' THEN 1 END) AS answeredCalls,
             COUNT(CASE WHEN c.status = 'MISSED' THEN 1 END) AS missedCalls,
             COALESCE(SUM(CASE WHEN c.status = 'ANSWERED' THEN c.duration_seconds END), 0) AS handleSecondsSum,
             COALESCE(SUM(CASE WHEN c.status = 'ANSWERED' THEN c.wait_seconds END), 0) AS waitSecondsSum,
             COUNT(CASE WHEN c.resolved_first_call = TRUE THEN 1 END) AS resolvedCalls,
             COUNT(c.resolved_first_call) AS resolvedKnown
      FROM agents a
      LEFT JOIN call_logs c ON c.agent_id = a.id
           AND c.call_start >= :fromTime AND c.call_start < :toTime
      WHERE a.active = TRUE
      GROUP BY a.id, a.employee_code, a.full_name
      ORDER BY a.full_name
      """, nativeQuery = true)
  List<AgentRow> agentStats(@Param("fromTime") LocalDateTime fromTime,
      @Param("toTime") LocalDateTime toTime);

  interface OverloadRow {
    Long getQueueId();

    String getQueueName();

    Integer getMaxWaiting();

    String getHourBucket();

    Long getWaiting();
  }

  @Query(value = """
      SELECT q.id AS queueId, q.name AS queueName, q.max_waiting AS maxWaiting,
             DATE_FORMAT(c.call_start, '%Y-%m-%d %H:00') AS hourBucket,
             COUNT(*) AS waiting
      FROM call_logs c
      JOIN queues q ON q.id = c.queue_id
      WHERE q.active = TRUE
        AND c.wait_seconds >= :minWait
        AND c.call_start >= :fromTime AND c.call_start < :toTime
      GROUP BY q.id, q.name, q.max_waiting, hourBucket
      HAVING COUNT(*) > q.max_waiting
      ORDER BY waiting DESC
      """, nativeQuery = true)
  List<OverloadRow> overloadedHours(@Param("minWait") int minWait,
      @Param("fromTime") LocalDateTime fromTime,
      @Param("toTime") LocalDateTime toTime);

  interface HourlyRow {
    Integer getDayNumber();

    Integer getHourOfDay();

    Long getTotalCalls();

    Double getAvgHandleSeconds();
  }

  @Query(value = """
      SELECT WEEKDAY(call_start) AS dayNumber,
             HOUR(call_start) AS hourOfDay,
             COUNT(*) AS totalCalls,
             AVG(CASE WHEN status = 'ANSWERED' THEN duration_seconds END) AS avgHandleSeconds
      FROM call_logs
      WHERE call_start >= :fromTime AND call_start < :toTime
      GROUP BY WEEKDAY(call_start), HOUR(call_start)
      ORDER BY dayNumber, hourOfDay
      """, nativeQuery = true)
  List<HourlyRow> hourlyVolume(@Param("fromTime") LocalDateTime fromTime,
      @Param("toTime") LocalDateTime toTime);

  interface QualityRow {
    Long getTotal();

    Long getZeroDuration();

    Long getMissedWithDuration();

    Long getVeryLong();

    Long getFutureCalls();

    Long getNoResolution();

    Long getDuplicates();
  }

  @Query(value = """
      SELECT COUNT(*) AS total,
             COUNT(CASE WHEN status = 'ANSWERED' AND COALESCE(duration_seconds, 0) = 0 THEN 1 END) AS zeroDuration,
             COUNT(CASE WHEN status = 'MISSED' AND duration_seconds > 0 THEN 1 END) AS missedWithDuration,
             COUNT(CASE WHEN duration_seconds > 3600 THEN 1 END) AS veryLong,
             COUNT(CASE WHEN call_start > NOW() THEN 1 END) AS futureCalls,
             COUNT(CASE WHEN status = 'ANSWERED' AND resolved_first_call IS NULL THEN 1 END) AS noResolution,
             (SELECT CAST(COALESCE(SUM(d.extra), 0) AS SIGNED)
                FROM (SELECT COUNT(*) - 1 AS extra
                        FROM call_logs
                       GROUP BY agent_id, call_start
                      HAVING COUNT(*) > 1) d) AS duplicates
      FROM call_logs
      """, nativeQuery = true)
  QualityRow quality();

}