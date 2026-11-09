package com.n4marco.aoraforumbackend.modules.content.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record PostRevisionResponse(
        UUID id,
        int number,
        String status,
        String title,
        PostBody body,
        UUID categoryId,
        List<UUID> tagIds,
        boolean spoiler,
        String changeSummary,
        String submittedLevel,
        Instant submittedAt,
        Instant reviewedAt,
        String reviewReason,
        List<PostMediaResponse> media
) {}
