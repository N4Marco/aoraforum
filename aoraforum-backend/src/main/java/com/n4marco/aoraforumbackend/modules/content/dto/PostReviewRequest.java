package com.n4marco.aoraforumbackend.modules.content.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record PostReviewRequest(
        @NotNull
        UUID requestId,

        @Min(0)
        long baseVersion,

        @NotNull
        UUID revisionId,

        boolean approve,

        @Size(max = 2000)
        String reason
) {}
