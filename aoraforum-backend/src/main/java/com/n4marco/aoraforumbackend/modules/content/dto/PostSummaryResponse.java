package com.n4marco.aoraforumbackend.modules.content.dto;

import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagResponse;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record PostSummaryResponse(
        UUID id,
        long version,
        String status,
        String title,
        String excerpt,
        UUID categoryId,
        String categoryName,
        boolean spoiler,
        PostAuthorResponse author,
        Instant createdAt,
        Instant publishedAt,
        Instant updatedAt,
        String revisionStatus,
        PostMediaResponse thumbnail,
        int mediaCount,
        PostBody preview,
        boolean hasMoreContent,
        List<PostMediaResponse> previewMedia,
        String submittedLevel,
        Instant submittedAt,
        boolean revision,
        List<TagResponse> tags
) {}
