package com.n4marco.aoraforumbackend.modules.content.dto;

public record PostLimitsResponse(
        int maxCount,
        long maxImageBytes,
        int maxVideoCount,
        long maxVideoBytes
) {}
