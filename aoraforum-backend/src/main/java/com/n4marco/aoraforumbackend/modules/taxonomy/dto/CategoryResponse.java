package com.n4marco.aoraforumbackend.modules.taxonomy.dto;

import com.n4marco.aoraforumbackend.modules.taxonomy.entity.CategoryEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.enums.TaxonomyStatus;

import java.util.UUID;

public record CategoryResponse(
        UUID id,
        UUID parentId,
        String name,
        String slug,
        String description,
        TaxonomyStatus status,
        int sortOrder,
        boolean interactive
) {
    
    public static CategoryResponse from(CategoryEntity category) {
        return new CategoryResponse(
                category.getId(),
                category.getParent() == null ? null : category.getParent().getId(),
                category.getName(),
                category.getSlug(),
                category.getDescription(),
                category.getStatus(),
                category.getSortOrder(),
                category.isInteractive()
        );
    }
}

