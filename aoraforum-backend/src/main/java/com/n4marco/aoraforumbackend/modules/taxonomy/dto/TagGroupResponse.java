package com.n4marco.aoraforumbackend.modules.taxonomy.dto;

import com.n4marco.aoraforumbackend.modules.taxonomy.entity.TagGroupEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.enums.TaxonomyStatus;

import java.util.UUID;

public record TagGroupResponse(
        UUID id,
        String name,
        TaxonomyStatus status,
        int sortOrder,
        boolean interactive
) {
    public static TagGroupResponse from(TagGroupEntity group) {
        return new TagGroupResponse(
                group.getId(),
                group.getName(),
                group.getStatus(),
                group.getSortOrder(),
                group.getStatus() == TaxonomyStatus.ACTIVE
        );
    }
}
