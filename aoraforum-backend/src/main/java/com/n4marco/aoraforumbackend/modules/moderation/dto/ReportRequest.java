package com.n4marco.aoraforumbackend.modules.moderation.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.Set;
import java.util.UUID;

public record ReportRequest(
        @NotNull UUID targetId,
        @NotEmpty @Size(max = 15) Set<@NotBlank String> reasons,
        @Size(max = 4000) String details
) {
}
