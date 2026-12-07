package com.n4marco.aoraforumbackend.modules.profile.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record UpdateProfileRequest(
        @NotBlank @Size(min = 3, max = 50) String username,
        @NotBlank @Size(max = 100) String displayName,
        @Size(max = 500) String bio,
        @PastOrPresent LocalDate dateOfBirth,
        @NotNull @Pattern(regexp = "MALE|FEMALE|OTHER|UNDISCLOSED") String gender
) {
}
