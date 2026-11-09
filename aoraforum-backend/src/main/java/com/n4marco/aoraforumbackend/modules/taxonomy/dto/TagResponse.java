package com.n4marco.aoraforumbackend.modules.taxonomy.dto;

import com.n4marco.aoraforumbackend.modules.taxonomy.entity.TagEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.enums.TaxonomyStatus;

import java.time.Instant;
import java.util.UUID;

public record TagResponse(
        UUID id,
        String name,
        String slug,
        TaxonomyStatus status,
        UUID groupId,
        Instant createdAt,
        boolean interactive
) {
    
    public static TagResponse from(TagEntity tag) {
        return new TagResponse(
                tag.getId(),
                tag.getName(),
                tag.getSlug(),
                tag.getStatus(),
                tag.getGroup().getId(),
                tag.getCreatedAt(),
                tag.isInteractive()
        );
    }
}

