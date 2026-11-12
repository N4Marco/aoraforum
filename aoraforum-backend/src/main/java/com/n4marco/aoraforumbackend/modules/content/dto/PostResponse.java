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
        Instant updatedAt,
        PostAuthorResponse author,
        boolean canEdit,
        boolean hasRevisions,
        boolean canManage,
        boolean canReview,
        boolean canLock,
        boolean canUnlock,
        boolean canDelete,
        boolean canRestore,
        Instant deletedAt,
        Instant restoreUntil,
        List<PostRetentionHoldResponse> retentionHolds,
        boolean canFeature,
        boolean canFeatureHome,
        boolean featuredInCategory,
        boolean featuredHome,
        PostRevisionResponse publishedRevision,
        PostRevisionResponse pendingRevision,
        List<TagResponse> tags
) {}
