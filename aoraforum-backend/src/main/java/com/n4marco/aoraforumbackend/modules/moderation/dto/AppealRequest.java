package com.n4marco.aoraforumbackend.modules.moderation.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public record AppealRequest(
        @NotNull UUID actionId,
        @NotBlank @Size(max = 4000) String reason,
        @NotNull @Size(max = 5) List<@NotNull UUID> mediaIds
) {
}
