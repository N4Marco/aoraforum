package com.n4marco.aoraforumbackend.modules.moderation.dto;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

public record ReportResponse(
        UUID id,
        UUID targetId,
        Set<String> reasons,
        String details,
        String status,
        Instant submittedAt,
        ModerationPostReference post,
        ModerationDecisionSummary resolution
) {
}
