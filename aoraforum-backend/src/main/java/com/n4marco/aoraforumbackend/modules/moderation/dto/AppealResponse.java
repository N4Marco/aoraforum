package com.n4marco.aoraforumbackend.modules.moderation.dto;

import com.n4marco.aoraforumbackend.modules.content.dto.PostMediaResponse;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AppealResponse(
        UUID id,
        String appellantName,
        String reason,
        String status,
        String resolution,
        Instant submittedAt,
        long version,
        boolean canResolve,
        ModerationActionResponse action,
        List<PostMediaResponse> media,
        String resolverName,
        Instant resolvedAt,
        String resolveBlockedReason
) {
}
