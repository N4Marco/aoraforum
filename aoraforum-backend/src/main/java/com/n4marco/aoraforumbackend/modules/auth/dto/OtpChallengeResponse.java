package com.n4marco.aoraforumbackend.modules.auth.dto;

public record OtpChallengeResponse(
        String transactionToken,
        long expiresInSeconds,
        String message
) {}
