package com.n4marco.aoraforumbackend.modules.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PasskeyRegistrationStartRequest(
        @NotBlank
        @Size(max = 340)
        String email,

        @NotBlank
        @Size(min = 3, max = 50)
        String username
) {}
