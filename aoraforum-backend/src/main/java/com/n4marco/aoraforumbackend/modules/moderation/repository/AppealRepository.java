package com.n4marco.aoraforumbackend.modules.moderation.repository;

import com.n4marco.aoraforumbackend.modules.moderation.entity.Appeal;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Set;
import java.util.UUID;

public interface AppealRepository extends JpaRepository<Appeal, UUID> {

    boolean existsByActionIdAndStatus(UUID action, String status);

    List<Appeal> findByAppellantIdOrderBySubmittedAtDescIdDesc(UUID actor, Pageable pageable);

    @Query("""
            SELECT a FROM Appeal a
              JOIN ModerationAction action ON action.id = a.actionId
              JOIN ModerationCase c ON c.id = action.caseId
            WHERE a.appellantId = :actor AND c.targetId = :post
            ORDER BY a.submittedAt DESC, a.id DESC
            """)
    List<Appeal> forPostAndAppellant(UUID post, UUID actor, Pageable pageable);

    @Query("""
            SELECT a FROM Appeal a
              JOIN ModerationAction action ON action.id = a.actionId
              JOIN ModerationCase c ON c.id = action.caseId
              JOIN Post p ON p.id = c.targetId
              WHERE a.status = 'PENDING'
              AND p.categoryId IN :categories
              ORDER BY a.submittedAt, a.id
            """)
    List<Appeal> queue(Set<UUID> categories, Pageable pageable);
}
