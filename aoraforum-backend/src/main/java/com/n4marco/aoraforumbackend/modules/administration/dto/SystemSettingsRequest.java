package com.n4marco.aoraforumbackend.modules.administration.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record SystemSettingsRequest(
        @Min(1)
        @Max(100)
        int maxMediaCount,

        @Min(1048576)
        @Max(104857600)
        long maxImageBytes,

        @Min(0)
        @Max(10)
        int maxVideoCount,

        @Min(1048576)
        @Max(1073741824)
        long maxVideoBytes,

        @Min(1)
        @Max(50)
        int maxFeatured,

        @Min(1)
        @Max(10000)
        int reportThreshold,

        @NotBlank
        String version
) {
}
