package com.n4marco.aoraforumbackend.integration.media.service;

import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;
import com.n4marco.aoraforumbackend.core.exceptions.BadRequestException;
import com.n4marco.aoraforumbackend.integration.media.dto.MediaUploadResponse;
import com.n4marco.aoraforumbackend.integration.media.entity.MediaAsset;
import com.n4marco.aoraforumbackend.integration.media.entity.MediaUploadIntent;
import com.n4marco.aoraforumbackend.integration.media.model.ImageContent;
import com.n4marco.aoraforumbackend.integration.media.repository.MediaAssetRepository;
import com.n4marco.aoraforumbackend.integration.media.repository.MediaUploadIntentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.io.IOException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class MediaService {
    private final MediaAssetRepository assets;
    private final MediaUploadIntentRepository intents;
    private final R2StorageService storage;
    private final ValidatedImageReader reader;
    private final MediaDeletionService deletion;
    private final ApplicationProperties properties;

    @Transactional
    public MediaUploadResponse startImage(UUID userId, String mime, String namespace, long maximumBytes) {
        MediaUploadIntent intent = intents.save(MediaUploadIntent.image(userId, mime, namespace, maximumBytes));
        return MediaUploadResponse.from(intent.getId(), storage.presignUpload(intent.getObjectKey(), mime));
    }

    @Transactional
    public MediaAsset finalizeImage(UUID userId, UUID intentId, String namespace) throws IOException {
        MediaUploadIntent intent = intents.findForUpdate(intentId)
                .filter(value -> value.usableBy(userId, Instant.now()))
                .filter(value -> value.getObjectKey().startsWith("uploads/" + namespace + "/" + userId + "/"))
                .orElseThrow(() -> new BadRequestException("Lượt tải ảnh đã hết hạn hoặc không thuộc tài khoản này."));
        ImageContent image = reader.read(intent.getObjectKey(), intent.getExpectedMimeType(), Math.toIntExact(intent.getMaximumBytes()));
        String finalizedKey = intent.getObjectKey().substring("uploads/".length());
        storage.copyObject(intent.getObjectKey(), finalizedKey, image.eTag());
        String checksum;
        try {
            checksum = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(image.bytes()));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
        intent.finalizeAt(Instant.now());
        return assets.save(MediaAsset.image(userId, intentId, finalizedKey, intent.getExpectedMimeType(), image.bytes().length, checksum));
    }

    @Transactional
    public void deleteAfterCommit(MediaAsset asset) {
        asset.markPendingDelete(Instant.now());
        UUID id = asset.getId();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                try {
                    deletion.delete(id);
                } catch (RuntimeException exception) {
                    log.warn("Chưa thể xóa media {} trên R2, worker sẽ thử lại", id);
                }
            }
        });
    }

    public String publicUrl(String key) {
        return properties.r2().publicUrl() + "/" + key;
    }
}
