package com.n4marco.aoraforumbackend.modules.auth.service;

import java.util.List;

public record AuthorizationSnapshot(
        List<String> roles,
        long permissionVersion
) {}
