package com.n4marco.aoraforumbackend.modules.reputation.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "reputation_entries")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ReputationEntry {

    @Id
    private UUID id;

    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "source_type")
    private String sourceType;

    @Column(name = "source_id")
    private UUID sourceId;

    private long delta;

    @Column(name = "idempotency_key")
    private String idempotencyKey;

    @Column(name = "occurred_at")
    private Instant occurredAt;

    public static ReputationEntry featured(UUID user, UUID post, long delta, String key) {
        ReputationEntry entry = new ReputationEntry();
        entry.id = UUID.randomUUID();
        entry.userId = user;
        entry.sourceId = post;
        entry.sourceType = "FEATURED_BONUS";
        entry.delta = delta;
        entry.idempotencyKey = key;
        entry.occurredAt = Instant.now();
        return entry;
    }
}
