package com.n4marco.aoraforumbackend.modules.profile.dto;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record ProfileResponse(
        UUID id, String username, String displayName, String bio, String avatarUrl,
        String email, LocalDate dateOfBirth, String gender, List<String> roles, Instant registeredAt
) {
}
