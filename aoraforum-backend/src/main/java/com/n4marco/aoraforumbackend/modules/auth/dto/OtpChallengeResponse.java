package com.n4marco.aoraforumbackend.modules.auth.dto;

import java.time.Duration;
import java.time.Instant;

public record OtpChallengeResponse(
        String transactionToken,
        long expiresInSeconds,
        Instant expiresAt,
        String message
) {
    public static OtpChallengeResponse from(String transactionToken, Instant expiresAt, String message) {
        long expiresInSeconds = Math.max(0, Duration.between(Instant.now(), expiresAt).toSeconds());
        return new OtpChallengeResponse(transactionToken, expiresInSeconds, expiresAt, message);
    }
}
