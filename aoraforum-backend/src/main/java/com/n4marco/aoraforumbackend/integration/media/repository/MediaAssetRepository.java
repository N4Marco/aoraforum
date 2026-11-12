package com.n4marco.aoraforumbackend.integration.media.repository;

import com.n4marco.aoraforumbackend.integration.media.entity.MediaAsset;
import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MediaAssetRepository extends JpaRepository<MediaAsset, UUID> {

    Optional<MediaAsset> findByUploadIntentId(UUID uploadIntentId);

    List<MediaAsset> findByStatusAndReferenceCountAndUploadedAtBefore(
            String status,
            int referenceCount,
            Instant before,
            Pageable page
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT m FROM MediaAsset m WHERE m.id = :id AND m.status = 'PENDING_DELETE' AND m.referenceCount = 0")
    Optional<MediaAsset> findPendingForUpdate(UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "-2"))
    @Query("SELECT m FROM MediaAsset m WHERE m.status = 'PENDING_DELETE' AND m.referenceCount = 0 AND m.deleteAfter <= :now ORDER BY m.deleteAfter")
    List<MediaAsset> findPendingDeletion(Instant now, Pageable pageable);
}
