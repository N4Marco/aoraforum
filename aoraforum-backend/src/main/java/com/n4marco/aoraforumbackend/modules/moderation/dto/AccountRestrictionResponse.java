package com.n4marco.aoraforumbackend.modules.moderation.dto;

import java.time.Instant;

public record AccountRestrictionResponse(
        String type,
        String status,
        Instant endsAt
) {
}
