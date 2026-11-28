package com.n4marco.aoraforumbackend.modules.content.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record PostReviewClaimRequest(@Min(0) long baseVersion, @NotNull UUID revisionId) {}
