package com.n4marco.aoraforumbackend.modules.moderation.dto;

import jakarta.validation.constraints.Min;

public record CaseVersionRequest(
        @Min(0) long version
) {
}
