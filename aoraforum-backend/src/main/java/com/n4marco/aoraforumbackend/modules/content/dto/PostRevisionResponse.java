package com.n4marco.aoraforumbackend.modules.content.dto;

import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagResponse;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record PostRevisionResponse(
        UUID id,
        String status,
        String title,
        PostBody body,
        UUID categoryId,
        String categoryName,
        List<UUID> tagIds,
        boolean spoiler,
        Instant submittedAt,
        Instant reviewedAt,
        List<PostMediaResponse> media,
        Instant createdAt,
        List<TagResponse> tags
) {}
