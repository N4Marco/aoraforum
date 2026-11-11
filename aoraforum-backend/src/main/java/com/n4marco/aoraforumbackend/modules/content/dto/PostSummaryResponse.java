package com.n4marco.aoraforumbackend.modules.content.dto;

import java.time.Instant;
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
        String revisionStatus,
        PostMediaResponse thumbnail,
        int mediaCount
) {}
