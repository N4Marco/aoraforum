package com.n4marco.aoraforumbackend.modules.moderation.dto;

public record ViolationPolicyResponse(
        String reason,
        String severity,
        String defaultAction
) {
}
