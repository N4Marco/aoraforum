package com.n4marco.aoraforumbackend.modules.content.repository;

import com.n4marco.aoraforumbackend.modules.content.entity.Post;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface PostRepository extends JpaRepository<Post, UUID> {

    boolean existsByCategoryId(UUID categoryId);

    @Modifying
    @Query("UPDATE Post p SET p.categoryId = :target, p.version = p.version + 1 WHERE p.categoryId = :source")
    int transfer(UUID source, UUID target);

    @Query("""
            SELECT p FROM Post p
            WHERE p.content.deletedAt IS NULL AND p.status = 'PUBLISHED'
              AND p.publishedAt >= coalesce(:from, p.publishedAt)
              AND p.categoryId = coalesce(:categoryId, p.categoryId)
              AND (:filterTags = false OR EXISTS (
                  SELECT tagged.id FROM Post tagged JOIN tagged.tags tag
                  WHERE tagged.id = p.id AND tag.id IN :tagIds))
              AND (:search = '' OR EXISTS (
                  SELECT r.id FROM PostRevision r
                  WHERE r.id = p.publishedRevisionId AND lower(r.title) LIKE :search ESCAPE '!'))
              AND (p.publishedAt < :before OR (p.publishedAt = :before AND p.id < :beforeId))
            ORDER BY p.publishedAt DESC, p.id DESC
            """)
    List<Post> published(UUID categoryId, String search, boolean filterTags, List<UUID> tagIds,
                         Instant from, Instant before, UUID beforeId, Pageable pageable);

    @Query("""
            SELECT p FROM Post p
            WHERE p.content.authorId = :authorId
              AND p.purgedAt IS NULL
              AND (:publishedOnly = false OR (p.status = 'PUBLISHED' AND p.content.deletedAt IS NULL))
              AND ((CASE WHEN :publishedOnly = true THEN p.publishedAt ELSE p.content.createdAt END) < :before
                OR ((CASE WHEN :publishedOnly = true THEN p.publishedAt ELSE p.content.createdAt END) = :before AND p.id < :beforeId))
            ORDER BY CASE WHEN :publishedOnly = true THEN p.publishedAt ELSE p.content.createdAt END DESC, p.id DESC
            """)
    List<Post> mine(UUID authorId, boolean publishedOnly, Instant before, UUID beforeId, Pageable pageable);

    @Query(value = """
            SELECT p.* FROM posts p JOIN content_items content ON content.id = p.id
            WHERE p.publication_status = 'DELETED' AND p.purged_at IS NULL AND content.deleted_at <= :before
              AND NOT EXISTS (SELECT 1 FROM post_retention_holds h WHERE h.post_id = p.id
                  AND h.released_at IS NULL AND (h.expires_at IS NULL OR h.expires_at > CURRENT_TIMESTAMP))
              AND NOT EXISTS (SELECT 1 FROM moderation_cases c
                  WHERE c.target_id = p.id AND c.status <> 'RESOLVED')
              AND NOT EXISTS (SELECT 1 FROM appeals a
                  JOIN moderation_actions action ON action.id = a.action_id
                  JOIN moderation_cases c ON c.id = action.moderation_case_id
                  WHERE c.target_id = p.id AND a.status = 'PENDING')
            ORDER BY content.deleted_at, p.id
            """, nativeQuery = true)
    List<Post> expired(Instant before, Pageable pageable);

}
