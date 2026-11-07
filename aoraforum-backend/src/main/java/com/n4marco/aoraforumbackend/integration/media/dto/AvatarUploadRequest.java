package com.n4marco.aoraforumbackend.integration.media.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record AvatarUploadRequest(
        @NotBlank @Pattern(regexp = "image/(jpeg|png|webp)") String mime
) {}
