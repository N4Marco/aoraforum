package com.n4marco.aoraforumbackend.modules.content.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagResponse;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record PostResponse(
        UUID id,
        long version,
        String status,
        UUID categoryId,
        String categoryName,
        boolean spoiler,
        Instant createdAt,
        Instant publishedAt,
        Instant updatedAt,
        PostAuthorResponse author,
        boolean canEdit,
        boolean hasRevisions,
        boolean canReview,
        PostRevisionResponse publishedRevision,
        PostRevisionResponse pendingRevision,
        List<TagResponse> tags,
        @JsonInclude(JsonInclude.Include.NON_NULL)
        PostReviewClaimResponse reviewClaim
) {}
