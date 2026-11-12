package com.n4marco.aoraforumbackend.modules.content.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "post_retention_holds")
@Getter
@NoArgsConstructor
public class PostRetentionHold {

    @Id
    private UUID id;

    @Column(name = "post_id", nullable = false)
    private UUID postId;

    private String reason;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "expires_at")
    private Instant expiresAt;

    @Column(name = "released_at")
    private Instant releasedAt;

    public static PostRetentionHold create(UUID id, UUID post, String reason, Instant expiresAt) {
        PostRetentionHold hold = new PostRetentionHold();
        hold.id = id;
        hold.postId = post;
        hold.reason = reason.trim();
        hold.createdAt = Instant.now();
        hold.expiresAt = expiresAt;
        return hold;
    }

    public void release() {
        if (releasedAt == null) {
            releasedAt = Instant.now();
        }
    }
}
