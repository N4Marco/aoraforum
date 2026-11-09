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
              AND (:categoryId IS NULL OR p.categoryId = :categoryId)
              AND (p.publishedAt < :before OR (p.publishedAt = :before AND p.id < :beforeId))
            ORDER BY p.publishedAt DESC, p.id DESC
            """)
    List<Post> published(UUID categoryId, Instant before, UUID beforeId, Pageable pageable);

    @Query("""
            SELECT p FROM Post p
            WHERE p.content.authorId = :authorId
              AND (p.content.createdAt < :before OR (p.content.createdAt = :before AND p.id < :beforeId))
            ORDER BY p.content.createdAt DESC, p.id DESC
            """)
    List<Post> mine(UUID authorId, Instant before, UUID beforeId, Pageable pageable);

}
