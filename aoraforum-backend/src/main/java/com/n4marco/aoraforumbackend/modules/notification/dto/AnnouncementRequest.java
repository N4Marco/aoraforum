package com.n4marco.aoraforumbackend.modules.notification.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record AnnouncementRequest(
        @NotBlank
        @Size(max = 200)
        String title,

        @NotBlank
        @Size(max = 4000)
        String body,

        @NotBlank
        @Pattern(regexp = "GENERAL|MAINTENANCE")
        String kind,

        @NotNull
        Instant publishAt,

        Instant startsAt,
        Instant endsAt,

        @PositiveOrZero
        long version
) {
}
