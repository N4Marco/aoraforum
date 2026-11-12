package com.n4marco.aoraforumbackend.modules.content.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public record PostWriteRequest(
        @NotNull
        UUID requestId,

        @Min(0)
        long baseVersion,

        @NotNull
        @Size(max = 300)
        String title,

        @NotNull
        @Valid
        PostBody body,

        @NotNull
        UUID categoryId,

        @NotNull
        @Size(max = 30)
        List<@NotNull UUID> tagIds,

        boolean spoiler,

        @Size(max = 1000)
        String changeSummary
) {}
