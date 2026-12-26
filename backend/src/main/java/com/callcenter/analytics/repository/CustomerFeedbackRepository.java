package com.callcenter.analytics.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.callcenter.analytics.dto.FeedbackItem;
import com.callcenter.analytics.entity.CustomerFeedback;

public interface CustomerFeedbackRepository extends JpaRepository<CustomerFeedback, Long> {

    interface SummaryRow {
        Long getResponses();

        Double getAvgRating();

        Long getPositive();

        Long getNeutral();

        Long getNegative();

        Long getR1();

        Long getR2();

        Long getR3();

        Long getR4();

        Long getR5();
    }

    interface AgentRow {
        Long getAgentId();

        String getEmployeeCode();

        String getFullName();

        Long getResponses();

        Double getAvgRating();

        Long getPositive();

        Long getNegative();
    }

    @Query(value = """
            SELECT COUNT(*) AS responses,
                   AVG(f.rating) AS avgRating,
                   COUNT(CASE WHEN f.rating >= 4 THEN 1 END) AS positive,
                   COUNT(CASE WHEN f.rating = 3 THEN 1 END) AS neutral,
                   COUNT(CASE WHEN f.rating <= 2 THEN 1 END) AS negative,
                   COUNT(CASE WHEN f.rating = 1 THEN 1 END) AS r1,
                   COUNT(CASE WHEN f.rating = 2 THEN 1 END) AS r2,
                   COUNT(CASE WHEN f.rating = 3 THEN 1 END) AS r3,
                   COUNT(CASE WHEN f.rating = 4 THEN 1 END) AS r4,
                   COUNT(CASE WHEN f.rating = 5 THEN 1 END) AS r5
            FROM customer_feedback f
            JOIN call_logs c ON c.id = f.call_log_id
            WHERE c.call_start >= :fromTime AND c.call_start < :toTime
            """, nativeQuery = true)
    SummaryRow summary(@Param("fromTime") LocalDateTime fromTime,
            @Param("toTime") LocalDateTime toTime);

    @Query(value = """
            SELECT a.id AS agentId, a.employee_code AS employeeCode, a.full_name AS fullName,
                   COUNT(f.id) AS responses,
                   AVG(f.rating) AS avgRating,
                   COUNT(CASE WHEN f.rating >= 4 THEN 1 END) AS positive,
                   COUNT(CASE WHEN f.rating <= 2 THEN 1 END) AS negative
            FROM agents a
            LEFT JOIN (
                SELECT fb.id, fb.agent_id, fb.rating
                FROM customer_feedback fb
                JOIN call_logs c ON c.id = fb.call_log_id
                WHERE c.call_start >= :fromTime AND c.call_start < :toTime
            ) f ON f.agent_id = a.id
            WHERE a.active = TRUE
            GROUP BY a.id, a.employee_code, a.full_name
            """, nativeQuery = true)
    List<AgentRow> agentStats(@Param("fromTime") LocalDateTime fromTime,
            @Param("toTime") LocalDateTime toTime);

    @Query(value = """
            SELECT new com.callcenter.analytics.dto.FeedbackItem(
                   f.id, a.fullName, q.name, f.rating, f.comment, c.callStart)
            FROM CustomerFeedback f
            JOIN f.callLog c
            JOIN f.agent a
            JOIN c.queue q
            WHERE (:agentId IS NULL OR a.id = :agentId)
              AND (:rating IS NULL OR f.rating = :rating)
              AND c.callStart >= :fromTime AND c.callStart < :toTime
            ORDER BY c.callStart DESC
            """, countQuery = """
            SELECT COUNT(f)
            FROM CustomerFeedback f
            JOIN f.callLog c
            WHERE (:agentId IS NULL OR f.agent.id = :agentId)
              AND (:rating IS NULL OR f.rating = :rating)
              AND c.callStart >= :fromTime AND c.callStart < :toTime
            """)
    Page<FeedbackItem> search(@Param("agentId") Long agentId,
            @Param("rating") Integer rating,
            @Param("fromTime") LocalDateTime fromTime,
            @Param("toTime") LocalDateTime toTime,
            Pageable pageable);
}