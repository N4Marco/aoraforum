package com.n4marco.aoraforumbackend.modules.moderation.repository;

import com.n4marco.aoraforumbackend.modules.moderation.entity.ModerationAction;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface ModerationActionRepository extends JpaRepository<ModerationAction, UUID> {

    @Query("""
            SELECT a FROM ModerationAction a JOIN ModerationCase c ON c.id = a.caseId
            WHERE c.targetId = :post
            """)
    List<ModerationAction> forPost(UUID post);

    @Query("""
            SELECT count(a) > 0 FROM ModerationAction a
              JOIN ModerationCase c ON c.id = a.caseId
              WHERE c.targetId = :target
              AND a.decidedAt > :after
              AND a.reversedAt IS NULL
              AND a.type NOT IN ('MARK_FALSE_REPORT', 'COMPENSATE_APPEAL', 'RESTORE_PUBLISHED')
            """)
    boolean newerAction(UUID target, Instant after);

    List<ModerationAction> findByAffectedUserIdOrderByDecidedAtDescIdDesc(UUID user, Pageable pageable);

    @Query("""
            SELECT a FROM ModerationAction a JOIN ModerationCase c ON c.id = a.caseId
            WHERE a.affectedUserId = :user AND c.targetId = :post
            ORDER BY a.decidedAt DESC, a.id DESC
            """)
    List<ModerationAction> forPostAndUser(UUID post, UUID user, Pageable pageable);

    List<ModerationAction> findByCaseIdOrderByDecidedAtDesc(UUID caseId);

}
