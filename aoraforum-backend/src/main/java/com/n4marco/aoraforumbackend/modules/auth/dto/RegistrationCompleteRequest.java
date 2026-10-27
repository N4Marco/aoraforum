package com.n4marco.aoraforumbackend.modules.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegistrationCompleteRequest(
        @NotBlank
        @Size(max = 128)
        String transactionToken,

        @NotBlank
        @Pattern(regexp = "^[0-9]{6}$")
        String otp,

        @Size(max = 255)
        String installationId,

        @Size(max = 100)
        String deviceName
) {}
