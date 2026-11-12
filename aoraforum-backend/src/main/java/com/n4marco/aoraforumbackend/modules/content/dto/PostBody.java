package com.n4marco.aoraforumbackend.modules.content.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record PostBody(
        @NotNull
        @Size(max = 200)
        @Valid
        List<PostBlock> blocks
) {}
