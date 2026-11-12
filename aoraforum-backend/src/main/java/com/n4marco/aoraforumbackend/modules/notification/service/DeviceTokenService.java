package com.n4marco.aoraforumbackend.modules.notification.service;

import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.core.service.security.OpaqueTokenService;
import com.n4marco.aoraforumbackend.integration.firebase.service.FcmTokenCipher;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthSessionStatus;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthSessionRepository;
import com.n4marco.aoraforumbackend.modules.notification.dto.FcmRecipient;
import com.n4marco.aoraforumbackend.modules.notification.entity.DeviceToken;
import com.n4marco.aoraforumbackend.modules.notification.repository.DeviceTokenRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DeviceTokenService {

    private final DeviceTokenRepository tokens;
    private final AuthSessionRepository sessions;
    private final OpaqueTokenService opaque;
    private final FcmTokenCipher cipher;

    @Transactional
    public void register(AuthPrincipal actor, String value) {
        var session = sessions.findById(actor.sessionId()).orElseThrow(() -> new AuthException(
                HttpStatus.UNAUTHORIZED, "ERR_AUTH_SESSION", "Phiên đăng nhập đã hết hạn."));
        Instant now = Instant.now();
        if (session.getStatus() != AuthSessionStatus.ACTIVE || !session.getIdleExpiresAt().isAfter(now)
                || !session.getAbsoluteExpiresAt().isAfter(now)) {
            throw new AuthException(HttpStatus.UNAUTHORIZED, "ERR_AUTH_SESSION", "Phiên đăng nhập đã hết hạn.");
        }
        if (!session.getUser().getId().equals(actor.userId())) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_DEVICE_OWNER", "Thiết bị không thuộc tài khoản này.");
        }
        String hash = opaque.hash(value);
        DeviceToken token = tokens.findByTokenHash(hash).orElseGet(DeviceToken::new);
        tokens.findByDeviceIdAndStatus(session.getDevice().getId(), "ACTIVE").stream()
                .filter(current -> !current.getTokenHash().equals(hash)).forEach(current -> current.disable(false));
        token.register(session.getDevice(), hash, cipher.encrypt(value));
        tokens.save(token);
    }

    @Transactional
    public void disable(AuthPrincipal actor) {
        sessions.findById(actor.sessionId()).filter(session -> session.getUser().getId().equals(actor.userId()))
                .ifPresent(session -> tokens.findByDeviceIdAndStatus(session.getDevice().getId(), "ACTIVE")
                        .forEach(token -> token.disable(false)));
    }

    @Transactional(readOnly = true)
    public List<FcmRecipient> recipients(UUID user) {
        return tokens.recipients(user).stream()
                .map(token -> new FcmRecipient(token.getId(), cipher.decrypt(token.getEncryptedToken()))).toList();
    }

    @Transactional
    public void invalidate(UUID id) {
        tokens.findById(id).ifPresent(token -> token.disable(true));
    }
}
