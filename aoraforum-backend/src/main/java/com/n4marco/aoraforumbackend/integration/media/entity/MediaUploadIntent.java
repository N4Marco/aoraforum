package com.n4marco.aoraforumbackend.integration.media.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "media_upload_intents")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class MediaUploadIntent {

    @Id
    private UUID id;

    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(name = "object_key", nullable = false, unique = true, length = 1024)
    private String objectKey;

    @Column(name = "expected_type", nullable = false, length = 20)
    private String expectedType;

    @Column(name = "expected_mime_type", nullable = false, length = 150)
    private String expectedMimeType;

    @Column(name = "maximum_bytes", nullable = false)
    private long maximumBytes;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "finalized_at")
    private Instant finalizedAt;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Version
    @Column(name = "entity_version", nullable = false)
    private long version;

    public static MediaUploadIntent image(UUID ownerId, String mime, String namespace, long maximumBytes) {
        MediaUploadIntent intent = new MediaUploadIntent();
        intent.id = UUID.randomUUID();
        intent.ownerId = ownerId;
        intent.objectKey = "uploads/" + namespace + "/" + ownerId + "/" + intent.id;
        intent.expectedType = "IMAGE";
        intent.expectedMimeType = mime;
        intent.maximumBytes = maximumBytes;
        intent.status = "ISSUED";
        intent.createdAt = Instant.now();
        intent.expiresAt = intent.createdAt.plus(Duration.ofMinutes(10));
        return intent;
    }

    public static MediaUploadIntent postMedia(UUID id, UUID ownerId, String mime, long maximumBytes) {
        MediaUploadIntent intent = image(ownerId, mime, "posts", maximumBytes);
        intent.id = id;
        intent.objectKey = "uploads/posts/" + ownerId + "/" + id;
        intent.expectedType = mime.startsWith("video/") ? "VIDEO" : "IMAGE";
        return intent;
    }

    public boolean usableBy(UUID ownerId, Instant now) {
        return this.ownerId.equals(ownerId) && status.equals("ISSUED") && expiresAt.isAfter(now);
    }

    public void renew() {
        expiresAt = Instant.now().plus(Duration.ofMinutes(10));
    }

    public void finalizeAt(Instant now) {
        status = "FINALIZED";
        finalizedAt = now;
    }

    public void markTemporaryObjectRemoved(String finalKey) {
        objectKey = finalKey;
    }

    public void expire() {
        status = "EXPIRED";
    }
}
