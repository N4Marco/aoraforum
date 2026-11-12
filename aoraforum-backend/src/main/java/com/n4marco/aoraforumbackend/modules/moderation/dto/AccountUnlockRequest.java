package com.n4marco.aoraforumbackend.modules.moderation.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record AccountUnlockRequest(
        @NotBlank @Size(max = 4000) String reason
) {
}
