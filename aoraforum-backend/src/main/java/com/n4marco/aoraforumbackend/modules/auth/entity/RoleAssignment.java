package com.n4marco.aoraforumbackend.modules.auth.entity;

import com.n4marco.aoraforumbackend.modules.auth.enums.RoleScopeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "role_assignments")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class RoleAssignment {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "role_id", nullable = false)
    private Role role;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "assigned_by", nullable = false)
    private User assignedBy;

    @Enumerated(EnumType.STRING)
    @Column(name = "scope_type", nullable = false, length = 20)
    private RoleScopeType scopeType;

    @Column(name = "scope_category_id")
    private UUID scopeCategoryId;

    @Column(name = "valid_from", nullable = false, updatable = false)
    private Instant validFrom;

    @Column(name = "valid_until")
    private Instant validUntil;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    public static RoleAssignment createGlobal(User user, Role role, User assignedBy, Instant now) {
        RoleAssignment assignment = new RoleAssignment();
        assignment.id = UUID.randomUUID();
        assignment.user = user;
        assignment.role = role;
        assignment.assignedBy = assignedBy;
        assignment.scopeType = RoleScopeType.GLOBAL;
        assignment.validFrom = now;
        return assignment;
    }

    public static RoleAssignment create(User user, Role role, User assignedBy, RoleScopeType scope,
                                        UUID categoryId, Instant validUntil, Instant now) {
        RoleAssignment assignment = createGlobal(user, role, assignedBy, now);
        assignment.scopeType = scope;
        assignment.scopeCategoryId = categoryId;
        assignment.validUntil = validUntil;
        return assignment;
    }

    public void revoke(Instant now) {
        revokedAt = now.isBefore(validFrom) ? validFrom : now;
    }
}
