package com.n4marco.aoraforumbackend.modules.content.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public record PostRetentionHoldRequest(
        @NotNull
        UUID id,

        @Min(0)
        long baseVersion,

        @NotBlank
        @Size(max = 1000)
        String reason,

        Instant expiresAt
) {}
