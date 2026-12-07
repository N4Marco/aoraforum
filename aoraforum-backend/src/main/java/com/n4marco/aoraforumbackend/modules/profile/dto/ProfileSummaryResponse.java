package com.n4marco.aoraforumbackend.modules.profile.dto;

import java.util.UUID;

public record ProfileSummaryResponse(UUID id, String displayName, String avatarUrl) {
}
