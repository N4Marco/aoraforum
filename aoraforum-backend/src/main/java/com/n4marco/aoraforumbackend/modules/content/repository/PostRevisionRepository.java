package com.n4marco.aoraforumbackend.modules.content.repository;

import com.n4marco.aoraforumbackend.modules.content.entity.PostRevision;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface PostRevisionRepository extends JpaRepository<PostRevision, UUID> {

    List<PostRevision> findByPostIdOrderByNumberDesc(UUID postId);

    boolean existsByPostIdAndBaseRevisionIdIsNotNullAndSubmittedAtIsNotNull(UUID postId);

    @Query("SELECT coalesce(max(r.number), 0) FROM PostRevision r WHERE r.postId = :postId")
    int lastNumber(UUID postId);

    @Query("""
            SELECT r FROM PostRevision r
            WHERE r.status = 'REVIEWING'
              AND r.categoryId IN :categories
              AND EXISTS (SELECT p.id FROM Post p WHERE p.id = r.postId
                          AND p.pendingRevisionId = r.id AND p.content.deletedAt IS NULL
                          AND p.categoryId IN :categories
                          AND p.status IN ('PUBLISHED', 'REVIEWING'))
            ORDER BY r.queuePriority DESC, r.submittedAt ASC, r.id ASC
            """)
    Slice<PostRevision> queue(Collection<UUID> categories, Pageable pageable);

}
