package com.n4marco.aoraforumbackend.modules.auth.dto;

import java.time.Instant;

public record OtpChallengeResponse(
        String transactionToken,
        Instant expiresAt,
        String message
) {
    public static OtpChallengeResponse from(String transactionToken, Instant expiresAt, String message) {
        return new OtpChallengeResponse(transactionToken, expiresAt, message);
    }
}
