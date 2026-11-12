package com.n4marco.aoraforumbackend.modules.moderation.dto;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public record ModerationCaseResponse(
        UUID id,
        UUID targetId,
        UUID postId,
        String title,
        String author,
        String categoryName,
        String status,
        String severity,
        int reportCount,
        long version,
        UUID claimedBy,
        Instant openedAt,
        boolean canResolve,
        Map<String, Object> content,
        List<ReportResponse> reports,
        List<ModerationActionResponse> actions
) {
}
