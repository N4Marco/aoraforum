package com.n4marco.aoraforumbackend.modules.auth.dto;

import java.time.Instant;

public record OAuthCompleteResponse(
        boolean linkRequired,
        String linkTicket,
        String email,
        AuthSessionResponse session,
        Instant linkExpiresAt
) {
    public static OAuthCompleteResponse from(boolean linkRequired, String linkTicket, String email,
                                              AuthSessionResponse session, Instant linkExpiresAt) {
        return new OAuthCompleteResponse(linkRequired, linkTicket, email, session, linkExpiresAt);
    }
}
