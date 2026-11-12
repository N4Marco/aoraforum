package com.n4marco.aoraforumbackend.modules.content.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "content_reviews")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ContentReview {

    @Id
    private UUID id;

    @Column(name = "revision_id", nullable = false)
    private UUID revisionId;

    @Column(name = "reviewer_id")
    private UUID reviewerId;

    @Column(nullable = false)
    private String status;

    private String decision;

    @Column(length = 2000)
    private String reason;

    @Column(name = "claimed_at")
    private Instant claimedAt;

    @Column(name = "decided_at")
    private Instant decidedAt;

    @Version
    @Column(name = "entity_version", nullable = false)
    private long version;

    public static ContentReview pending(UUID revisionId) {
        ContentReview review = new ContentReview();
        review.id = UUID.randomUUID();
        review.revisionId = revisionId;
        review.status = "PENDING";
        return review;
    }

    public void decide(UUID actor, boolean approve, String reason) {
        this.reviewerId = actor;
        this.status = "DECIDED";
        this.decision = approve ? "APPROVED" : "REJECTED";
        this.reason = reason;
        this.decidedAt = Instant.now();
    }

    public void cancel() {
        status = "CANCELLED";
    }

}
