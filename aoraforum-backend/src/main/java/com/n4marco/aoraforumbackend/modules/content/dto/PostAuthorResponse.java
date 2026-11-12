package com.n4marco.aoraforumbackend.modules.content.dto;

import java.util.UUID;

public record PostAuthorResponse(
        UUID id,
        String displayName,
        String avatarUrl
) {}
