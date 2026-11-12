package com.n4marco.aoraforumbackend.modules.content.dto;

import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagResponse;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record PostRevisionResponse(
        UUID id,
        UUID baseRevisionId,
        int number,
        String status,
        String title,
        PostBody body,
        UUID categoryId,
        String categoryName,
        List<UUID> tagIds,
        boolean spoiler,
        String changeSummary,
        String submittedLevel,
        Instant submittedAt,
        Instant reviewedAt,
        String reviewReason,
        List<PostMediaResponse> media,
        Instant createdAt,
        PostAuthorResponse reviewer,
        List<TagResponse> tags
) {}
