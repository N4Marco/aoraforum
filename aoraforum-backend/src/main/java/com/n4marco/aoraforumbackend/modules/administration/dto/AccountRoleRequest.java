package com.n4marco.aoraforumbackend.modules.administration.dto;

import com.n4marco.aoraforumbackend.modules.auth.enums.RoleScopeType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

public record AccountRoleRequest(
        @NotBlank @Pattern(regexp = "USER|MODERATOR") String role,
        @NotNull RoleScopeType scope,
        @NotNull Set<@NotNull UUID> categoryIds,
        Instant validUntil,
        @NotBlank @Pattern(regexp = "[0-9]{1,19}") String permissionVersion,
        @NotBlank @Size(max = 1000) String reason
) {
}
