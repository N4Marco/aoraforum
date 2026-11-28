package com.n4marco.aoraforumbackend.modules.content.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagResponse;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record PostSummaryResponse(
        UUID id,
        String status,
        String title,
        String excerpt,
        String categoryName,
        boolean spoiler,
        PostAuthorResponse author,
        Instant createdAt,
        Instant publishedAt,
        Instant updatedAt,
        String revisionStatus,
        PostThumbnailResponse thumbnail,
        int mediaCount,
        PostBody preview,
        boolean hasMoreContent,
        List<PostMediaResponse> previewMedia,
        Instant submittedAt,
        boolean revision,
        List<TagResponse> tags,
        @JsonInclude(JsonInclude.Include.NON_NULL)
        PostReviewClaimResponse reviewClaim
) {}
