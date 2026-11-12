package com.n4marco.aoraforumbackend.modules.notification.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DeviceTokenRequest(
        @NotBlank
        @Size(max = 4096)
        String token
) {
}
