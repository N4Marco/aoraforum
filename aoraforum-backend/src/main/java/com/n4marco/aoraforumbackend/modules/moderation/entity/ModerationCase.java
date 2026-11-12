package com.n4marco.aoraforumbackend.modules.moderation.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "moderation_cases")
@Getter
@Setter
@NoArgsConstructor
public class ModerationCase {

    @Id
    private UUID id = UUID.randomUUID();

    @Column(name = "target_id")
    private UUID targetId;

    @Column(name = "claimed_by")
    private UUID claimedBy;

    private String status = "OPEN";

    private String severity = "LOW";

    @Column(name = "report_count")
    private int reportCount;

    @Column(name = "opened_at")
    private Instant openedAt = Instant.now();

    @Column(name = "claimed_at")
    private Instant claimedAt;

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    @Version
    @Column(name = "entity_version")
    private long version;
}
