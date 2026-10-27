package com.n4marco.aoraforumbackend.modules.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PasskeyCompleteRequest(
        @NotBlank
        @Size(max = 128)
        String transactionToken,

        @NotBlank
        @Size(max = 32768)
        String credential,

        @Size(max = 255)
        String installationId,

        @Size(max = 100)
        String deviceName
) {}
