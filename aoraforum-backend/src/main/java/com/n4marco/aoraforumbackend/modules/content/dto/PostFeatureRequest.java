package com.n4marco.aoraforumbackend.modules.content.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.util.UUID;

public record PostFeatureRequest(
        @NotNull
        UUID requestId,

        @Min(0)
        long baseVersion,

        boolean featured,

        @NotNull
        @Pattern(regexp = "home|category")
        String route
) {}
