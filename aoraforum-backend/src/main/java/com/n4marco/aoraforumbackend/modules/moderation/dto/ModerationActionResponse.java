package com.n4marco.aoraforumbackend.modules.moderation.dto;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public record ModerationActionResponse(
        UUID id,
        UUID caseId,
        UUID targetId,
        ModerationPostReference post,
        UUID actorId,
        String actorName,
        String severity,
        String type,
        String reason,
        Instant decidedAt,
        Instant reversedAt,
        Map<String, Object> beforeState,
        Map<String, Object> afterState,
        boolean canAppeal,
        boolean canUnlockAccount,
        Instant appealUntil,
        AccountRestrictionResponse restriction
) {
}
