package com.n4marco.aoraforumbackend.modules.taxonomy.dto;

import com.n4marco.aoraforumbackend.modules.taxonomy.enums.SortDirection;
import jakarta.validation.constraints.NotNull;

public record ReorderTaxonomyRequest(
        @NotNull SortDirection direction
) {}
