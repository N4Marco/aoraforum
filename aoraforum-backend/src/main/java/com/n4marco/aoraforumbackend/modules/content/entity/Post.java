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
@Table(name = "posts")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Post {

    @Id
    private UUID id;

    @Column(name = "author_id", nullable = false)
    private UUID authorId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "published_revision_id")
    private UUID publishedRevisionId;

    @Column(name = "pending_revision_id")
    private UUID pendingRevisionId;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Version
    @Column(name = "entity_version", nullable = false)
    private long version;

    public static Post create(UUID id, UUID authorId) {
        Post post = new Post();
        post.id = id;
        post.authorId = authorId;
        post.createdAt = Instant.now();
        post.updatedAt = post.createdAt;
        return post;
    }

    public void edit(UUID revisionId) {
        pendingRevisionId = revisionId;
    }

    public void publish(UUID revisionId) {
        publishedRevisionId = revisionId;
        pendingRevisionId = null;
    }

    public void touch() {
        updatedAt = Instant.now();
    }
}
