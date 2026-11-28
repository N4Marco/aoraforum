package com.n4marco.aoraforumbackend.modules.content.dto;

public record PostReviewClaimResponse(
        String status,
        PostAuthorResponse reviewer,
        boolean canClaim,
        boolean canRelease,
        String rejectionReason
) {}
