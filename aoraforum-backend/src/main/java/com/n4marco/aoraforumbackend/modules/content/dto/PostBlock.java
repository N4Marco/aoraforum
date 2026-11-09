package com.n4marco.aoraforumbackend.modules.content.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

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

        UUID mediaId
) {}
