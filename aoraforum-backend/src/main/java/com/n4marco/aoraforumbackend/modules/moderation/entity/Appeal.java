package com.n4marco.aoraforumbackend.modules.moderation.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "appeals")
@Getter
@Setter
@NoArgsConstructor
public class Appeal {

    @Id
    private UUID id = UUID.randomUUID();

    @Column(name = "action_id")
    private UUID actionId;

    @Column(name = "appellant_id")
    private UUID appellantId;

    @Column(name = "resolver_id")
    private UUID resolverId;

    private String status = "PENDING";

    private String reason;

    private String resolution;

    @Column(name = "submitted_at")
    private Instant submittedAt = Instant.now();

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    @ElementCollection
    @CollectionTable(name = "appeal_media", joinColumns = @JoinColumn(name = "appeal_id"))
    @Column(name = "media_id")
    @OrderColumn(name = "sort_order")
    private List<UUID> mediaIds = new ArrayList<>();

    @Version
    @Column(name = "entity_version")
    private long version;
}
