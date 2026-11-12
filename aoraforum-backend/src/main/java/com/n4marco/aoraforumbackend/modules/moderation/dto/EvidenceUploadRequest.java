package com.n4marco.aoraforumbackend.modules.moderation.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record EvidenceUploadRequest(
        @NotBlank @Pattern(regexp = "image/(jpeg|png|webp)") String mimeType
) {
}
