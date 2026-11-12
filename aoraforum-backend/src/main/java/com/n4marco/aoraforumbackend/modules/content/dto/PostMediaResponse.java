package com.n4marco.aoraforumbackend.modules.content.dto;

import java.util.UUID;

public record PostMediaResponse(
        UUID id,
        String type,
        String url,
        String mimeType,
        long sizeBytes
) {}
