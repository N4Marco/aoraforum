package com.n4marco.aoraforumbackend.modules.auth.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record AccountSessionsResponse(List<Session> sessions) {
    public static AccountSessionsResponse from(List<Session> sessions) {
        return new AccountSessionsResponse(sessions);
    }

    public record Session(UUID id, String deviceName, Instant lastUsedAt, boolean current, Instant expiresAt) {
        public static Session from(UUID id, String deviceName, Instant lastUsedAt, boolean current, Instant expiresAt) {
            return new Session(id, deviceName, lastUsedAt, current, expiresAt);
        }
    }
}
