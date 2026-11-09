package com.n4marco.aoraforumbackend.integration.media.service;

import com.n4marco.aoraforumbackend.integration.media.repository.MediaAssetRepository;
import com.n4marco.aoraforumbackend.integration.media.repository.MediaUploadIntentRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;

@Slf4j
@Service
@EnableScheduling
@RequiredArgsConstructor
public class MediaCleanupService {
    private final MediaAssetRepository assets;
    private final MediaUploadIntentRepository intents;
    private final R2StorageService storage;
    private final MediaDeletionService deletion;

    @Scheduled(fixedDelay = 60000)
    @Transactional
    public void cleanup() {
        var page = PageRequest.of(0, 50);
        Instant now = Instant.now();

        for (var asset : assets.findByStatusAndReferenceCountAndUploadedAtBefore(
                "ACTIVE", 0, now.minus(Duration.ofDays(1)), page)) {
            asset.markPendingDelete(now);
        }

        for (var intent : intents.findFinalizedTemporary(now, page)) {
            try {
                storage.deleteObject(intent.getObjectKey());
                intent.markTemporaryObjectRemoved(intent.getObjectKey().substring("uploads/".length()));
            } catch (RuntimeException exception) {
                log.warn("Chưa thể dọn ảnh tạm {}, sẽ thử lại", intent.getId());
            }
        }
        for (var intent : intents.findAbandoned(now.minus(Duration.ofDays(1)), page)) {
            try {
                storage.deleteObject(intent.getObjectKey());
                storage.deleteObject(intent.getObjectKey().substring("uploads/".length()));
                intent.expire();
            } catch (RuntimeException exception) {
                log.warn("Chưa thể dọn upload {}, sẽ thử lại", intent.getId());
            }
        }
        for (var asset : assets.findPendingDeletion(now, page)) {
            try {
                deletion.deletePending(asset);
            } catch (RuntimeException exception) {
                log.warn("Chưa thể xóa media {}, sẽ thử lại", asset.getId());
            }
        }
    }
}
