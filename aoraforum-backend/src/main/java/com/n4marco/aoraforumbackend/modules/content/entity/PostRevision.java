package com.n4marco.aoraforumbackend.modules.content.entity;

import com.n4marco.aoraforumbackend.modules.content.dto.PostBody;
import com.n4marco.aoraforumbackend.modules.content.dto.PostWriteRequest;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "post_revisions")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PostRevision {

    @Id
    private UUID id;

    @Column(name = "post_id", nullable = false)
    private UUID postId;

    @Column(name = "category_id", nullable = false)
    private UUID categoryId;

    @Column(nullable = false, length = 300)
    private String title;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private PostBody body;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "tag_ids", nullable = false, columnDefinition = "jsonb")
    private List<UUID> tagIds;

    @Column(nullable = false)
    private boolean spoiler;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private PostStatus status;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "submitted_at")
    private Instant submittedAt;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Column(name = "reviewer_id")
    private UUID reviewerId;

    @Column(name = "rejection_reason", length = 2000)
    private String rejectionReason;

    public static PostRevision draft(UUID postId) {
        PostRevision revision = new PostRevision();
        revision.id = UUID.randomUUID();
        revision.postId = postId;
        revision.status = PostStatus.DRAFT;
        revision.createdAt = Instant.now();
        return revision;
    }

    public void write(PostWriteRequest request) {
        title = request.title().trim();
        body = request.body();
        categoryId = request.categoryId();
        tagIds = List.copyOf(request.tagIds());
        spoiler = request.spoiler();
    }

    public void submit() {
        status = PostStatus.REVIEWING;
        submittedAt = Instant.now();
    }

    public void claim(UUID actor) {
        reviewerId = actor;
    }

    public void decide(boolean approved, String reason) {
        status = approved ? PostStatus.PUBLISHED : PostStatus.REJECTED;
        rejectionReason = approved ? null : reason;
        reviewedAt = Instant.now();
    }
}
