package com.n4marco.aoraforumbackend.core.repository;

import com.n4marco.aoraforumbackend.core.entity.OutboxEvent;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface OutboxEventRepository extends JpaRepository<OutboxEvent, UUID> {

    List<OutboxEvent> findByAggregateTypeAndAggregateId(String type, UUID id);

    @Query("""
            SELECT e FROM OutboxEvent e WHERE e.aggregateType = 'POST'
              AND e.eventType IN ('POST_PUBLISHED', 'POST_REJECTED')
              AND e.status IN ('PENDING', 'RETRY') AND e.availableAt <= :now
            ORDER BY e.createdAt, e.id
            """)
    List<OutboxEvent> readyPostResults(Instant now, Pageable pageable);

}
