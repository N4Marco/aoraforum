package com.n4marco.aoraforumbackend.modules.content.entity;

import com.n4marco.aoraforumbackend.modules.taxonomy.entity.TagEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "posts")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Post {

    @Id
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId
    @JoinColumn(name = "id")
    private ContentItem content;

    @Column(name = "category_id", nullable = false)
    private UUID categoryId;

    @Column(name = "published_revision_id")
    private UUID publishedRevisionId;

    @Column(name = "pending_revision_id")
    private UUID pendingRevisionId;

    @Column(name = "publication_status", nullable = false)
    private String status;

    @Column(nullable = false)
    private boolean spoiler;

    @Column(name = "lock_source")
    private String lockSource;

    @Column(name = "locked_by")
    private UUID lockedBy;

    @Column(name = "locked_at")
    private Instant lockedAt;

    @Column(name = "published_at")
    private Instant publishedAt;

    @Column(name = "first_submitted_at")
    private Instant firstSubmittedAt;

    @Version
    @Column(name = "entity_version", nullable = false)
    private long version;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @Column(name = "deleted_from_status")
    private String deletedFromStatus;

    @Column(name = "deleted_by")
    private UUID deletedBy;

    @Column(name = "purged_at")
    private Instant purgedAt;

    @ManyToMany
    @JoinTable(name = "post_tags",
            joinColumns = @JoinColumn(name = "post_id"),
            inverseJoinColumns = @JoinColumn(name = "tag_id"))
    private Set<TagEntity> tags = new HashSet<>();

    public void replaceTags(Set<TagEntity> tags) {
        this.tags.clear();
        this.tags.addAll(tags);
    }

    public static Post create(ContentItem content, UUID categoryId) {
        Post post = new Post();
        post.content = content;
        post.categoryId = categoryId;
        post.status = "DRAFT";
        return post;
    }

    public void edit(UUID revisionId, UUID categoryId, boolean spoiler) {
        pendingRevisionId = revisionId;

        if (publishedRevisionId == null) {
            status = "DRAFT";
            this.categoryId = categoryId;
            this.spoiler = spoiler;
        }
    }

    public void submit() {
        if (firstSubmittedAt == null) {
            firstSubmittedAt = Instant.now();
        }

        if (publishedRevisionId == null) {
            status = "REVIEWING";
        }
    }

    public void publish(PostRevision revision) {
        publishedRevisionId = revision.getId();
        pendingRevisionId = null;
        categoryId = revision.getCategoryId();
        spoiler = revision.isSpoiler();
        status = "PUBLISHED";
        publishedAt = Instant.now();
    }

    public void reject() {
        if (publishedRevisionId == null) {
            status = "REJECTED";
        }
    }

    public void lock(UUID actor, String source) {
        status = "LOCKED";
        lockSource = source;
        lockedBy = actor;
        lockedAt = Instant.now();
    }

    public void unlock() {
        status = "PUBLISHED";
        lockSource = null;
        lockedBy = null;
        lockedAt = null;
    }

    public void delete(UUID actor) {
        deletedFromStatus = status;
        deletedBy = actor;
        status = "DELETED";
        content.delete();
    }

    public void restore() {
        status = deletedFromStatus;
        deletedFromStatus = null;
        deletedBy = null;
        content.restore();
    }

    public void purge() {
        purgedAt = Instant.now();
        tags.clear();
    }

    public void touch() {
        // Bảo đảm mỗi lần ghi revision cũng cập nhật version của bài viết.
        updatedAt = Instant.now();
    }

    public void markSpoiler(boolean value) {
        spoiler = value;
        touch();
    }

}
