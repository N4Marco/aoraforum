package com.n4marco.aoraforumbackend.modules.auth.dto;

public record AuthCapabilitiesResponse(
        boolean googleOAuth,
        boolean appleOAuth,
        boolean passkey
) {}
