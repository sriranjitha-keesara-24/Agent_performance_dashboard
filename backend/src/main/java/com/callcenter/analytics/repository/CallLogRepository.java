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
}