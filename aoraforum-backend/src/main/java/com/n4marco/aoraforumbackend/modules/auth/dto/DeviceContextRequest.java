package com.n4marco.aoraforumbackend.modules.auth.dto;

import jakarta.validation.constraints.Size;

public record DeviceContextRequest(
        @Size(max = 255)
        String installationId,

        @Size(max = 100)
        String deviceName
) {}
