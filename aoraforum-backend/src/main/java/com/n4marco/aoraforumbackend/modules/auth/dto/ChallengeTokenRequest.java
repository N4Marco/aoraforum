package com.n4marco.aoraforumbackend.modules.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ChallengeTokenRequest(
        @NotBlank
        @Size(max = 128)
        String transactionToken
) {}
