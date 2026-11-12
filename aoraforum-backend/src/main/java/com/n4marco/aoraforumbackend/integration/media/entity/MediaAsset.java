package com.n4marco.aoraforumbackend.integration.media.entity;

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
@Table(name = "media_assets")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class MediaAsset {

    @Id
    private UUID id;

    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(name = "upload_intent_id", unique = true)
    private UUID uploadIntentId;

    @Column(nullable = false, length = 20)
    private String type;

    @Column(nullable = false, length = 20)
    private String status;

    @Column(name = "object_key", nullable = false, unique = true, length = 1024)
    private String objectKey;

    @Column(name = "mime_type", nullable = false, length = 150)
    private String mimeType;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Column(nullable = false, length = 128)
    private String checksum;

    @Column(name = "reference_count", nullable = false)
    private int referenceCount;

    @Column(name = "uploaded_at", nullable = false)
    private Instant uploadedAt;

    @Column(name = "delete_after")
    private Instant deleteAfter;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    @Version
    @Column(name = "entity_version", nullable = false)
    private long version;

    public static MediaAsset image(UUID ownerId, UUID intentId, String key, String mime, long size, String checksum) {
        MediaAsset asset = new MediaAsset();
        asset.id = UUID.randomUUID();
        asset.ownerId = ownerId;
        asset.uploadIntentId = intentId;
        asset.type = "IMAGE";
        asset.status = "ACTIVE";
        asset.objectKey = key;
        asset.mimeType = mime;
        asset.sizeBytes = size;
        asset.checksum = checksum;
        asset.referenceCount = 1;
        asset.uploadedAt = Instant.now();
        return asset;
    }

    public static MediaAsset postMedia(UUID owner, UUID intent, String key, String mime, long size, String checksum) {
        MediaAsset asset = image(owner, intent, key, mime, size, checksum);
        asset.type = mime.startsWith("video/") ? "VIDEO" : "IMAGE";
        asset.referenceCount = 0;
        return asset;
    }

    public void markPendingDelete(Instant now) {
        referenceCount = 0;
        status = "PENDING_DELETE";
        deleteAfter = now;
    }

    public void retainReference() {
        referenceCount++;
    }

    public void releaseReference() {
        if (referenceCount > 0) {
            referenceCount--;
        }
    }

    public void markDeleted(Instant now) {
        status = "DELETED";
        deletedAt = now;
    }
}
