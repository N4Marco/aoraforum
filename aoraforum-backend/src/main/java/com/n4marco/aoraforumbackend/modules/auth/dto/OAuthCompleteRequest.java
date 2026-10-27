package com.n4marco.aoraforumbackend.modules.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record OAuthCompleteRequest(
        @NotBlank
        @Size(max = 4096)
        String code,

        @NotBlank
        @Size(max = 256)
        String state,

        @NotBlank
        @Size(max = 500)
        String redirectUri,

        @Size(max = 255)
        String installationId,

        @Size(max = 100)
        String deviceName
) {}
