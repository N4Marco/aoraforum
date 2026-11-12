package com.n4marco.aoraforumbackend.modules.administration.dto;

public record SystemSettingsResponse(
        int maxMediaCount,
        long maxImageBytes,
        int maxVideoCount,
        long maxVideoBytes,
        int maxFeatured,
        int reportThreshold,
        String version
) {
}
