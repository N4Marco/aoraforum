package com.n4marco.aoraforumbackend.modules.content.dto;

import com.n4marco.aoraforumbackend.modules.content.entity.PostRetentionHold;

import java.time.Instant;
import java.util.UUID;

public record PostRetentionHoldResponse(UUID id, String reason, Instant createdAt, Instant expiresAt) {
    public static PostRetentionHoldResponse from(PostRetentionHold hold) {
        return new PostRetentionHoldResponse(hold.getId(), hold.getReason(), hold.getCreatedAt(), hold.getExpiresAt());
    }
}
