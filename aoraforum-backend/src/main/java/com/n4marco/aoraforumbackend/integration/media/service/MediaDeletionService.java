package com.n4marco.aoraforumbackend.integration.media.service;

import com.n4marco.aoraforumbackend.integration.media.entity.MediaAsset;
import com.n4marco.aoraforumbackend.integration.media.repository.MediaAssetRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class MediaDeletionService {
    private final MediaAssetRepository assets;
    private final R2StorageService storage;

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void delete(UUID id) {
        assets.findPendingForUpdate(id).ifPresent(this::deletePending);
    }

    public void deletePending(MediaAsset asset) {
        storage.deleteObject(asset.getObjectKey());
        asset.markDeleted(Instant.now());
    }
}
