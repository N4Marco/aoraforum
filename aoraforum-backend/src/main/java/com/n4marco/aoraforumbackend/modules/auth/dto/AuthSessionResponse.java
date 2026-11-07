package com.n4marco.aoraforumbackend.modules.auth.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AuthSessionResponse(String accessToken, String refreshToken, String tokenType,
        long accessTokenExpiresInSeconds, Instant refreshTokenExpiresAt,
        String installationId, User user) {
    public static AuthSessionResponse from(String accessToken, String refreshToken, String tokenType,
                                          long accessTokenExpiresInSeconds, Instant refreshTokenExpiresAt,
                                          String installationId, User user) {
        return new AuthSessionResponse(accessToken, refreshToken, tokenType, accessTokenExpiresInSeconds,
                refreshTokenExpiresAt, installationId, user);
    }

    public record User(UUID id, String email, String username, List<String> roles) {
        public static User from(UUID id, String email, String username, List<String> roles) {
            return new User(id, email, username, roles);
        }
    }
}
