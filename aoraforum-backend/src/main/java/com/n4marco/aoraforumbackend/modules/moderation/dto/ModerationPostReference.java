package com.n4marco.aoraforumbackend.modules.moderation.dto;

import java.util.UUID;

public record ModerationPostReference(
        UUID id,
        String title,
        String route
) {
}
