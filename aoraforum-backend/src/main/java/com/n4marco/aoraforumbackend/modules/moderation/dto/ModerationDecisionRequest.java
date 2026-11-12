package com.n4marco.aoraforumbackend.modules.moderation.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ModerationDecisionRequest(
        @Min(0) long version,
        @NotBlank String action,
        @NotBlank String severity,
        @NotBlank @Size(max = 4000) String reason
) {
}
