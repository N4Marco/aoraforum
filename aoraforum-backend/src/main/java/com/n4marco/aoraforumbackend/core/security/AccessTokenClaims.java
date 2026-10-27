package com.n4marco.aoraforumbackend.core.security;

import java.util.UUID;

public record AccessTokenClaims(
        UUID userId,
        UUID sessionId,
        long permissionVersion
) {}
