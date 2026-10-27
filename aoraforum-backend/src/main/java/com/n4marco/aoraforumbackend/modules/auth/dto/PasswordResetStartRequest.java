package com.n4marco.aoraforumbackend.modules.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record PasswordResetStartRequest(
        @NotBlank
        @Size(max = 340)
        String email
) {}
