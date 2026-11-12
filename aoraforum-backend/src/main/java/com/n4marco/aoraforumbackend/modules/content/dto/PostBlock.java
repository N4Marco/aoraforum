package com.n4marco.aoraforumbackend.modules.content.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public record PostBlock(
        String id,

        String type,

        @NotNull
        String text,

        boolean bold,

        boolean italic,

        @Size(max = 2048)
        String url,

        UUID mediaId,

        @Size(max = 300)
        List<@NotNull @Valid PostTextSpan> spans,

        @Pattern(regexp = "left|center|right")
        String align,

        @Min(1)
        @Max(3)
        Integer level,

        @Min(25)
        @Max(100)
        Integer width
) {}
