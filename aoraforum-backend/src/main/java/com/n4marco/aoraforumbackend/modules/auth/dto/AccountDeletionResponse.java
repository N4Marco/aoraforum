package com.n4marco.aoraforumbackend.modules.auth.dto;

import java.time.Instant;

public record AccountDeletionResponse(String email, Instant restoreUntil) {
}
