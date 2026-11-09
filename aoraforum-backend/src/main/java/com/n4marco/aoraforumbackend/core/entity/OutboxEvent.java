package com.n4marco.aoraforumbackend.core.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "outbox_events")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class OutboxEvent {

    @Id
    private UUID id;

    @Column(name = "aggregate_type")
    private String aggregateType;

    @Column(name = "aggregate_id")
    private UUID aggregateId;

    @Column(name = "event_type")
    private String eventType;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Object> payload;

    private String status;

    private int attempts;

    @Column(name = "available_at")
    private Instant availableAt;

    @Column(name = "created_at")
    private Instant createdAt;

    public static OutboxEvent post(UUID postId, String type, Map<String, Object> payload) {
        OutboxEvent event = new OutboxEvent();
        event.id = UUID.randomUUID();
        event.aggregateType = "POST";
        event.aggregateId = postId;
        event.eventType = type;
        event.payload = payload;
        event.status = "PENDING";
        event.createdAt = Instant.now();
        event.availableAt = event.createdAt;
        return event;
    }
}
