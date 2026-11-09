package com.n4marco.aoraforumbackend.modules.content.dto;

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
        PostAuthorResponse author,
        boolean canEdit,
        boolean canReview,
        boolean canLock,
        boolean canUnlock,
        boolean canDelete,
        boolean interactive,
        boolean canFeature,
        boolean canFeatureHome,
        boolean featuredInCategory,
        boolean featuredHome,
        PostRevisionResponse publishedRevision,
        PostRevisionResponse pendingRevision,
        List<TagResponse> tags
) {}
