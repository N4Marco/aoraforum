package com.n4marco.aoraforumbackend.modules.moderation.repository;

import com.n4marco.aoraforumbackend.modules.moderation.entity.ModerationCase;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface ModerationCaseRepository extends JpaRepository<ModerationCase, UUID> {

    Optional<ModerationCase> findByTargetIdAndStatusNot(UUID target, String status);

    List<ModerationCase> findByStatus(String status);

    List<ModerationCase> findByTargetIdAndStatusOrderByResolvedAtDescIdDesc(UUID target, String status, Pageable pageable);

    @Query("""
            SELECT c FROM ModerationCase c
              JOIN Post p ON p.id = c.targetId
              WHERE c.status <> 'RESOLVED'
              AND (c.reportCount >= :threshold OR c.status = 'UNDER_REVIEW')
              AND p.categoryId IN :categories
              ORDER BY CASE c.severity WHEN 'CRITICAL' THEN 0 WHEN 'HIGH' THEN 1 WHEN 'MEDIUM' THEN 2 ELSE 3 END, c.openedAt, c.id
            """)
    List<ModerationCase> queue(Set<UUID> categories, int threshold, Pageable pageable);
}
