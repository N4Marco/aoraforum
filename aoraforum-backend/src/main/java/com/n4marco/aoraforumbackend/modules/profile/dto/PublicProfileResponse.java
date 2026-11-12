package com.n4marco.aoraforumbackend.modules.profile.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record PublicProfileResponse(
        UUID id,
        String username,
        String displayName,
        String bio,
        String avatarUrl,
        List<String> roles,
        Instant registeredAt
) {
}
