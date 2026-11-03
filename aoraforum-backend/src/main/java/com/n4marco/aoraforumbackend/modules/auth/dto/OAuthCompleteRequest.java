package com.n4marco.aoraforumbackend.modules.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record OAuthCompleteRequest(
        @NotBlank
        @Size(max = 8192)
        String idToken,

        @NotBlank
        @Size(max = 256)
        String state,

        @Size(max = 255)
        String installationId,

        @Size(max = 100)
        String deviceName
) {}
