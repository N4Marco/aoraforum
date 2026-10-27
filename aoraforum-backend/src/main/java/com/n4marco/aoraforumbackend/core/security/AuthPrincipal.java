package com.n4marco.aoraforumbackend.core.security;

import java.util.UUID;

public record AuthPrincipal(
        UUID userId,
        String email,
        String username,
        UUID sessionId
) {}
