package com.n4marco.aoraforumbackend.modules.taxonomy.dto;

import com.n4marco.aoraforumbackend.modules.taxonomy.enums.TaxonomyStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record CategoryRequest(
        
        @NotBlank 
        @Size(max = 100) 
        String name,

        @NotBlank 
        @Size(max = 120) 
        @Pattern(regexp = "[a-z0-9]+(?:-[a-z0-9]+)*") 
        String slug,

        @Size(max = 1000) 
        String description,

        UUID parentId,

        @NotNull 
        TaxonomyStatus status,

        @Min(0) 
        int sortOrder
) {}

