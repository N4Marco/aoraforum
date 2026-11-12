package com.n4marco.aoraforumbackend.modules.moderation.dto;

import java.time.Instant;

public record ModerationDecisionSummary(
        String type,
        String reason,
        String actorName,
        Instant decidedAt,
        boolean reversed
) {
}
