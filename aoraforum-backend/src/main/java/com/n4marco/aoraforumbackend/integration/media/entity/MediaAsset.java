package com.n4marco.aoraforumbackend.integration.media.entity;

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
@Table(name = "media_assets")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class MediaAsset {

    @Id
    private UUID id;

    @Column(name = "owner_id", nullable = false)
    private UUID ownerId;

    @Column(name = "object_key", nullable = false, unique = true, length = 1024)
    private String objectKey;

    @Column(name = "mime_type", nullable = false, length = 150)
    private String mimeType;

    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;

    @Column(name = "uploaded_at", nullable = false)
    private Instant uploadedAt;

    public static MediaAsset create(UUID ownerId, String key, String mimeType, long sizeBytes) {
        MediaAsset asset = new MediaAsset();
        asset.id = UUID.randomUUID();
        asset.ownerId = ownerId;
        asset.objectKey = key;
        asset.mimeType = mimeType;
        asset.sizeBytes = sizeBytes;
        asset.uploadedAt = Instant.now();
        return asset;
    }

    public boolean isVideo() {
        return mimeType.startsWith("video/");
    }
}
