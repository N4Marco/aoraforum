package com.n4marco.aoraforumbackend.integration.media.dto;

import java.util.UUID;

public record MediaUploadResponse(UUID id, String uploadUrl) {
    public static MediaUploadResponse from(UUID id, String uploadUrl) {
        return new MediaUploadResponse(id, uploadUrl);
    }
}
