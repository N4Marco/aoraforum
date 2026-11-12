package com.n4marco.aoraforumbackend.modules.administration.dto;

import com.n4marco.aoraforumbackend.modules.auth.enums.RoleScopeType;

import java.time.Instant;
import java.util.UUID;

public record RoleAssignmentResponse(
        UUID id,
        String role,
        RoleScopeType scope,
        UUID categoryId,
        String categoryName,
        Instant validFrom,
        Instant validUntil,
        String assignedBy
) {
}
