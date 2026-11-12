package com.n4marco.aoraforumbackend.modules.discovery.repository;

import com.n4marco.aoraforumbackend.modules.content.entity.Post;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface TrendingPostRepository extends Repository<Post, UUID> {

    @Query(value = """
            WITH ranked AS (
                SELECT p.id, p.published_at,
                    (c.upvote_count * :upWeight + c.downvote_count * :downWeight
                      + :commentWeight * (SELECT count(*) FROM comments cm JOIN content_items ci ON ci.id = cm.id
                          WHERE cm.post_id = p.id AND cm.status IN ('ACTIVE', 'EDITED') AND ci.deleted_at IS NULL))
                    / POWER(EXTRACT(EPOCH FROM (CAST(:asOf AS timestamptz) - p.published_at)) / 3600.0 + :ageOffset, :decay) AS ranking
                FROM posts p JOIN content_items c ON c.id = p.id
                JOIN post_revisions r ON r.id = p.published_revision_id
                WHERE p.publication_status = 'PUBLISHED' AND c.deleted_at IS NULL
                  AND c.moderation_status NOT IN ('REPORTED', 'UNDER_REVIEW')
                  AND p.published_at BETWEEN :windowStart AND :asOf
                  AND p.published_at >= COALESCE(CAST(:from AS timestamptz), :windowStart)
                  AND p.category_id = COALESCE(CAST(:categoryId AS uuid), p.category_id)
                  AND (:filterTags = false OR EXISTS (SELECT 1 FROM post_tags pt WHERE pt.post_id = p.id AND pt.tag_id IN :tagIds))
                  AND (:search = '' OR lower(r.title) LIKE :search ESCAPE '!')
                  AND (c.upvote_count + c.downvote_count < :threshold
                    OR CAST(c.upvote_count AS double precision) / GREATEST(c.upvote_count + c.downvote_count, 1) >= :agreement)
            )
            SELECT id, ranking, published_at AS "publishedAt" FROM ranked
            WHERE ranking < :beforeScore OR (ranking = :beforeScore
                AND (published_at < :beforeDate OR (published_at = :beforeDate AND id < :beforeId)))
            ORDER BY ranking DESC, published_at DESC, id DESC
            """, nativeQuery = true)
    List<TrendingPostRow> ranked(Instant asOf, Instant windowStart, Instant from, UUID categoryId,
                                 boolean filterTags, List<UUID> tagIds, String search,
                                 long threshold, double agreement, double upWeight, double downWeight,
                                 double commentWeight, double ageOffset, double decay,
                                 double beforeScore, Instant beforeDate, UUID beforeId, Pageable pageable);
}
