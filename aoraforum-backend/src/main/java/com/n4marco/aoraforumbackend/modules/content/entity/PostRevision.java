package com.n4marco.aoraforumbackend.modules.content.entity;

import com.n4marco.aoraforumbackend.modules.content.dto.PostBody;
import com.n4marco.aoraforumbackend.modules.content.dto.PostWriteRequest;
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

    @Column(name = "editor_id", nullable = false)
    private UUID editorId;

    @Column(name = "base_revision_id")
    private UUID baseRevisionId;

    @Column(name = "revision_number", nullable = false)
    private int number;

    @Column(name = "revision_type", nullable = false)
    private String type;

    @Column(nullable = false)
    private String status;

    @Column(nullable = false, length = 300)
    private String title;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private PostBody body;

    @Column(name = "search_text", columnDefinition = "text", insertable = false, updatable = false)
    private String searchText;

    @Column(name = "category_id", nullable = false)
    private UUID categoryId;

    @Column(nullable = false)
    private boolean spoiler;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "tag_ids", nullable = false, columnDefinition = "jsonb")
    private List<UUID> tagIds;

    @Column(name = "submitted_level")
    private String submittedLevel;

    @Column(name = "queue_priority", nullable = false)
    private int queuePriority;

    @Column(name = "change_summary", length = 1000)
    private String changeSummary;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "submitted_at")
    private Instant submittedAt;

    @Column(name = "reviewed_at")
    private Instant reviewedAt;

    @Version
    @Column(name = "entity_version", nullable = false)
    private long version;

    public static PostRevision create(Post post, UUID actor, int number) {
        PostRevision revision = new PostRevision();
        revision.id = UUID.randomUUID();
        revision.postId = post.getId();
        revision.editorId = actor;
        revision.number = number;
        revision.baseRevisionId = post.getPublishedRevisionId();
        revision.type = post.getPublishedRevisionId() == null ? "INITIAL" : "EDIT";
        revision.status = "DRAFT";
        revision.createdAt = Instant.now();
        return revision;
    }

    public void update(PostWriteRequest request) {
        title = request.title().trim();
        body = request.body();
        categoryId = request.categoryId();
        tagIds = List.copyOf(request.tagIds());
        spoiler = request.spoiler();
        changeSummary = request.changeSummary();
    }

    public void submit(String level, int priority) {
        status = "REVIEWING";
        submittedLevel = level;
        queuePriority = priority;
        submittedAt = Instant.now();
    }

    public void approve() {
        status = "PUBLISHED";
        reviewedAt = Instant.now();
    }

    public void reject() {
        status = "REJECTED";
        reviewedAt = Instant.now();
    }

    public void supersede() {
        status = "DRAFT";
    }

    public void purge() {
        title = "[Bài viết đã xóa]";
        body = new PostBody(List.of());
        changeSummary = null;
        tagIds = List.of();
    }

}
