package com.n4marco.aoraforumbackend.modules.auth.dto;

import java.util.List;
import java.util.UUID;

public record AuthUserResponse(
        UUID id,
        String email,
        String username,
        List<String> roles
) {}
