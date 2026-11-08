package com.n4marco.aoraforumbackend.modules.taxonomy.dto;

import java.util.UUID;

public record TransferCategoryRequest(
        boolean movePosts,
        UUID targetCategoryId,
        boolean moveChildren,
        UUID childrenParentId
) {}
