package com.n4marco.aoraforumbackend.modules.auth.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AuthSessionResponse(
        String accessToken,
        String refreshToken,
        Instant refreshTokenExpiresAt,
        User user
) {
    public record User(UUID id, String username, String displayName, String avatarUrl, List<String> roles) {
    }
}
