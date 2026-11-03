package com.n4marco.aoraforumbackend.modules.auth.dto;

/** Thông tin giao dịch dùng để yêu cầu Google ID token trên Android. */
public record OAuthStartResponse(
        String state,
        String nonce,
        String serverClientId
) {}
