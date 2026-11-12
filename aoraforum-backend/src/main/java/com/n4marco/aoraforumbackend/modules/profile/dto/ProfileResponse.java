package com.n4marco.aoraforumbackend.modules.profile.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record ProfileResponse(
        UUID id, String username, String displayName, String bio, String avatarUrl,
        String email, LocalDate dateOfBirth, String gender, Instant usernameChangedAt,
        List<String> roles, List<String> providers, long passkeyCount, Instant registeredAt
) {
    public static ProfileResponse from(
            UUID id, String username, String displayName, String bio, String avatarUrl,
            String email, LocalDate dateOfBirth, String gender, Instant usernameChangedAt,
            List<String> roles, List<String> providers, long passkeyCount, Instant registeredAt
    ) {
        return new ProfileResponse(id, username, displayName, bio, avatarUrl, email, dateOfBirth,
                gender, usernameChangedAt, roles, providers, passkeyCount, registeredAt);
    }
}
