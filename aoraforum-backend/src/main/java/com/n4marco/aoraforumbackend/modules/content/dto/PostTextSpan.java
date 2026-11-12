package com.n4marco.aoraforumbackend.modules.content.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record PostTextSpan(
        @NotNull
        String text,

        boolean bold,

        boolean italic,

        boolean underline,

        boolean strike,

        @Pattern(regexp = "#[0-9a-fA-F]{6}")
        String color,

        @Min(12)
        @Max(32)
        Integer fontSize,

        @Size(max = 2048)
        String url
) {}
