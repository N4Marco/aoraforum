package com.n4marco.aoraforumbackend.modules.auth.dto;

public record PasskeyOptionsResponse(
        String transactionToken,
        String publicKey
) {
    public static PasskeyOptionsResponse from(String transactionToken, String publicKey) {
        return new PasskeyOptionsResponse(transactionToken, publicKey);
    }
}
