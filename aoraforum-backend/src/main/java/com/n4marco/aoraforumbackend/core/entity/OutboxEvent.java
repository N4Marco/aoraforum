package com.n4marco.aoraforumbackend.core.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Entity
@Getter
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

    @Version
    @Column(name = "entity_version", nullable = false)
    private long version;

    @Column(name = "processed_at")
    private Instant processedAt;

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

    public boolean ready() {
        return (status.equals("PENDING") || status.equals("RETRY")) && !availableAt.isAfter(Instant.now());
    }

    public void processed() {
        status = "PROCESSED";
        processedAt = Instant.now();
    }

    public void retry() {
        attempts++;
        status = attempts >= 5 ? "DEAD_LETTER" : "RETRY";
        availableAt = Instant.now().plusSeconds(30L * attempts);
    }

    public void clearPostContent() {
        Map<String, Object> cleaned = new LinkedHashMap<>(payload);
        cleaned.put("title", "[Bài viết đã xóa]");
        cleaned.remove("reason");
        payload = cleaned;
    }
}
