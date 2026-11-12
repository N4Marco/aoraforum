package com.n4marco.aoraforumbackend.modules.content.repository;

import com.n4marco.aoraforumbackend.modules.content.entity.PostRetentionHold;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface PostRetentionHoldRepository extends JpaRepository<PostRetentionHold, UUID> {

    @Query("SELECT h FROM PostRetentionHold h WHERE h.postId = :post AND h.releasedAt IS NULL AND (h.expiresAt IS NULL OR h.expiresAt > :now) ORDER BY h.createdAt")
    List<PostRetentionHold> active(UUID post, Instant now);

    @Query(value = """
            SELECT EXISTS (
                SELECT 1 FROM post_retention_holds h WHERE h.post_id = :post
                  AND h.released_at IS NULL AND (h.expires_at IS NULL OR h.expires_at > :now)
                UNION ALL
                SELECT 1 FROM moderation_cases c WHERE c.target_id = :post AND c.status <> 'RESOLVED'
                UNION ALL
                SELECT 1 FROM appeals a
                  JOIN moderation_actions action ON action.id = a.action_id
                  JOIN moderation_cases c ON c.id = action.moderation_case_id
                WHERE c.target_id = :post AND a.status = 'PENDING'
            )
            """, nativeQuery = true)
    boolean held(UUID post, Instant now);
}
