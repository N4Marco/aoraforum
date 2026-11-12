package com.n4marco.aoraforumbackend.modules.moderation.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AppealDecisionRequest(
        @Min(0) long version,
        boolean accept,
        @NotBlank @Size(max = 4000) String reason
) {
}
