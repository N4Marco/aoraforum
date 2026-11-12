package com.n4marco.aoraforumbackend.modules.administration.dto;

import com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AccountResponse(
        UUID id,
        String username,
        String displayName,
        String email,
        String avatarUrl,
        UserStatus status,
        Instant registeredAt,
        List<String> roles,
        String permissionVersion,
        List<RoleAssignmentResponse> assignments,
        boolean canChangeRoles,
        String blockedReason
) {
}
