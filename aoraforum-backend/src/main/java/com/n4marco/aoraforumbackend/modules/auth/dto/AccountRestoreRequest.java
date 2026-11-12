package com.n4marco.aoraforumbackend.modules.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;

public record AccountRestoreRequest(
        @NotBlank
        @Size(max = 256)
        String transactionToken,
        @NotBlank
        @Pattern(regexp = "[0-9]{6}")
        String otp,
        @Size(max = 255)
        String installationId
) {
}
