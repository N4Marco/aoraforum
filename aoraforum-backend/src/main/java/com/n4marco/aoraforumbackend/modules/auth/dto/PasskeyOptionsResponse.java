package com.n4marco.aoraforumbackend.modules.auth.dto;

public record PasskeyOptionsResponse(
        String transactionToken,
        String publicKey
) {}
