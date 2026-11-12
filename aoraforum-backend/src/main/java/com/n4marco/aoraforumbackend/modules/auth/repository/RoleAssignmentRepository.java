package com.n4marco.aoraforumbackend.modules.auth.repository;

import com.n4marco.aoraforumbackend.modules.auth.entity.RoleAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface RoleAssignmentRepository extends JpaRepository<RoleAssignment, UUID> {

    List<RoleAssignment> findByUserIdAndRevokedAtIsNull(UUID userId);

    @Query("""
            SELECT assignment
            FROM RoleAssignment assignment
            JOIN FETCH assignment.role
            WHERE assignment.user.id = :userId
              AND assignment.revokedAt IS NULL
              AND assignment.validFrom <= :at
              AND (assignment.validUntil IS NULL OR assignment.validUntil > :at)
            """)
    List<RoleAssignment> findActiveAssignments(
            @Param("userId") UUID userId,
            @Param("at") Instant at
    );
}
