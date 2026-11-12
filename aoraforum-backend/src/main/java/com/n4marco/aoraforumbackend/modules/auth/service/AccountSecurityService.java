package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.modules.auth.dto.AccountSessionsResponse;
import com.n4marco.aoraforumbackend.modules.auth.entity.AuthSession;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthSessionRepository;
import com.n4marco.aoraforumbackend.modules.notification.repository.DeviceTokenRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AccountSecurityService {
    private final AuthSessionRepository sessions;
    private final DeviceTokenRepository deviceTokens;

    @Transactional(readOnly = true)
    public AccountSessionsResponse sessions(AuthPrincipal principal) {
        AuthSession current = sessions.findById(principal.sessionId()).orElseThrow();
        return AccountSessionsResponse.from(sessions.findUsableByUserId(principal.userId(), Instant.now()).stream()
                .map(session -> AccountSessionsResponse.Session.from(session.getTokenFamilyId(),
                        session.getDevice().getLabel(), session.getLastUsedAt(),
                        session.getTokenFamilyId().equals(current.getTokenFamilyId()),
                        session.getIdleExpiresAt().isBefore(session.getAbsoluteExpiresAt())
                                ? session.getIdleExpiresAt() : session.getAbsoluteExpiresAt()))
                .toList());
    }

    @Transactional
    public void revoke(UUID userId, UUID familyId) {
        Instant now = Instant.now();
        sessions.findActiveFamilyForUpdate(userId, familyId).forEach(session -> {
            session.revoke(now, "USER_REVOKED");
            deviceTokens.findByDeviceIdAndStatus(session.getDevice().getId(), "ACTIVE")
                    .forEach(token -> token.disable(false));
        });
    }
}
