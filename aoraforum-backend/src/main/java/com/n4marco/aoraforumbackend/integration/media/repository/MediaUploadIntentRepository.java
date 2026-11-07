package com.n4marco.aoraforumbackend.integration.media.repository;

import com.n4marco.aoraforumbackend.integration.media.entity.MediaUploadIntent;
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

public interface MediaUploadIntentRepository extends JpaRepository<MediaUploadIntent, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT i FROM MediaUploadIntent i WHERE i.id = :id")
    Optional<MediaUploadIntent> findForUpdate(UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "-2"))
    @Query("SELECT i FROM MediaUploadIntent i WHERE i.status = 'FINALIZED' AND i.objectKey LIKE 'uploads/%' AND i.expiresAt < :now ORDER BY i.expiresAt")
    List<MediaUploadIntent> findFinalizedTemporary(Instant now, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "-2"))
    @Query("SELECT i FROM MediaUploadIntent i WHERE i.status IN ('ISSUED', 'REJECTED') AND i.expiresAt < :before ORDER BY i.expiresAt")
    List<MediaUploadIntent> findAbandoned(Instant before, Pageable pageable);
}
