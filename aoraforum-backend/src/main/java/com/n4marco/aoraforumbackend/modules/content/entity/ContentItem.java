package com.n4marco.aoraforumbackend.modules.content.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "content_items")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ContentItem {

    @Id
    private UUID id;

    @Column(name = "content_type", nullable = false)
    private String contentType;

    @Column(name = "author_id")
    private UUID authorId;

    @Column(name = "moderation_status", nullable = false)
    private String moderationStatus;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    public static ContentItem create(UUID id, UUID authorId) {
        ContentItem item = new ContentItem();
        item.id = id;
        item.authorId = authorId;
        item.contentType = "POST";
        item.moderationStatus = "CLEAN";
        item.createdAt = Instant.now();
        return item;
    }

    public void delete() {
        deletedAt = Instant.now();
    }

    public void restore() {
        deletedAt = null;
    }

    public void moderate(String status) {
        moderationStatus = status;
    }

}
