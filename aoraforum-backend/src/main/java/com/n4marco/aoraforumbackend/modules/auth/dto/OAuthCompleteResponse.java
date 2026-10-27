package com.n4marco.aoraforumbackend.modules.auth.dto;

public record OAuthCompleteResponse(
        boolean linkRequired,
        String linkTicket,
        String email,
        AuthSessionResponse session
) {
    public static OAuthCompleteResponse authenticated(AuthSessionResponse session) {
        return new OAuthCompleteResponse(false, null, null, session);
    }

    public static OAuthCompleteResponse linkRequired(String linkTicket, String email) {
        return new OAuthCompleteResponse(true, linkTicket, email, null);
    }
}
