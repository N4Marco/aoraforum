package com.n4marco.aoraforumbackend.modules.content.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record PostUploadRequest(
        @NotBlank
        String mimeType,

        @NotNull
        UUID categoryId,

        @NotNull
        UUID requestId
) {}
