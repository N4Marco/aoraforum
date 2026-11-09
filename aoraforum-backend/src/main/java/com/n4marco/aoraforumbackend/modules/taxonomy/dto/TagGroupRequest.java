package com.n4marco.aoraforumbackend.modules.taxonomy.dto;

import com.n4marco.aoraforumbackend.modules.taxonomy.enums.TaxonomyStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record TagGroupRequest(
        @NotBlank
        @Size(max = 100)
        String name,

        @NotNull
        TaxonomyStatus status,

        @Min(0)
        int sortOrder
) {}
