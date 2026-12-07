package com.n4marco.aoraforumbackend.modules.content.repository;

import com.n4marco.aoraforumbackend.modules.content.entity.Post;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Collection;
import java.util.UUID;

public interface PostRepository extends JpaRepository<Post, UUID> {

    @Query(value = """
            SELECT p.* FROM posts p
            JOIN post_revisions r ON r.id = p.published_revision_id
            WHERE r.category_id = coalesce(:categoryId, r.category_id)
              AND r.reviewed_at >= coalesce(:fromDate, r.reviewed_at)
              AND lower(r.title) LIKE :search ESCAPE '!'
              AND (:tags = '' OR jsonb_exists_any(r.tag_ids, string_to_array(:tags, ',')))
            ORDER BY r.reviewed_at DESC, p.id DESC
            """, nativeQuery = true)
    Slice<Post> published(UUID categoryId, Instant fromDate, String search, String tags, Pageable pageable);

    @Query(value = """
            SELECT p.* FROM posts p
            JOIN post_revisions r ON r.id = p.published_revision_id
            WHERE p.author_id = :authorId
            ORDER BY r.reviewed_at DESC, p.id DESC
            """, nativeQuery = true)
    Slice<Post> publishedByAuthor(UUID authorId, Pageable pageable);

    @Query("""
            SELECT p FROM Post p
            WHERE p.authorId = :authorId AND (:publishedOnly = false OR p.publishedRevisionId IS NOT NULL)
            ORDER BY p.createdAt DESC, p.id DESC
            """)
    Slice<Post> mine(UUID authorId, boolean publishedOnly, Pageable pageable);

    @Query(value = """
            SELECT p.* FROM posts p
            JOIN post_revisions r ON r.id = p.pending_revision_id
            LEFT JOIN post_revisions public ON public.id = p.published_revision_id
            WHERE r.status = 'REVIEWING' AND r.category_id IN (:categories)
              AND coalesce(public.category_id, r.category_id) IN (:categories)
            ORDER BY r.submitted_at, r.id
            """, nativeQuery = true)
    Slice<Post> queue(Collection<UUID> categories, Pageable pageable);
}
