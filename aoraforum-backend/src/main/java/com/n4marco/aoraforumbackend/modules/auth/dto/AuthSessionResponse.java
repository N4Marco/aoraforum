package com.n4marco.aoraforumbackend.modules.auth.dto;

import java.time.Instant;

public record AuthSessionResponse(
        String accessToken,
        String refreshToken,
        String tokenType,
        long accessTokenExpiresInSeconds,
        Instant refreshTokenExpiresAt,
        String installationId,
        AuthUserResponse user
) {}
