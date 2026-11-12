package com.n4marco.aoraforumbackend.modules.notification.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

public record AnnouncementCancelRequest(
        @PositiveOrZero
        long version,

        @NotBlank
        @Size(max = 1000)
        String reason
) {
}
