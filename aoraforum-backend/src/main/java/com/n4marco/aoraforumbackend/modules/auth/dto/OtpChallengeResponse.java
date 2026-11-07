package com.n4marco.aoraforumbackend.modules.auth.dto;

public record OtpChallengeResponse(
        String transactionToken,
        long expiresInSeconds,
        String message
) {
    public static OtpChallengeResponse from(String transactionToken, long expiresInSeconds, String message) {
        return new OtpChallengeResponse(transactionToken, expiresInSeconds, message);
    }
}
