package com.n4marco.aoraforumbackend.modules.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank
        @Size(max = 340)
        String email,

        @NotBlank
        @Size(max = 128)
        String password,

        @Size(max = 255)
        String installationId,

        @Size(max = 100)
        String deviceName
) {}
