package com.n4marco.aoraforumbackend.modules.auth.dto;

public record OAuthStartResponse(
        String state,
        String nonce,
        String serverClientId
) {
    public static OAuthStartResponse from(String state, String nonce, String serverClientId) {
        return new OAuthStartResponse(state, nonce, serverClientId);
    }
}
