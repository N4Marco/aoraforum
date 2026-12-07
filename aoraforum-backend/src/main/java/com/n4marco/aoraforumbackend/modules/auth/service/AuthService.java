package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.core.config.ApplicationProperties;
import com.n4marco.aoraforumbackend.core.security.JwtTokenProvider;
import com.n4marco.aoraforumbackend.integration.mail.validation.EmailPolicy;
import com.n4marco.aoraforumbackend.core.security.OpaqueTokenService;
import com.n4marco.aoraforumbackend.modules.auth.dto.AuthSessionResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.LoginRequest;
import com.n4marco.aoraforumbackend.modules.auth.entity.AuthIdentity;
import com.n4marco.aoraforumbackend.modules.auth.entity.AuthSession;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthProvider;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthSessionStatus;
import com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthIdentityRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthSessionRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import com.n4marco.aoraforumbackend.modules.profile.service.ProfileService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Optional;
import java.util.List;
import java.util.UUID;

@Service
public class AuthService {

    private static final String ROTATED_REASON = "ROTATED";
    private static final String LOGOUT_REASON = "LOGOUT";
    private static final String REUSE_REASON = "REFRESH_TOKEN_REUSE";
    private static final String ACCOUNT_INACTIVE_REASON = "ACCOUNT_INACTIVE";
    private static final String CREDENTIAL_CHANGED_REASON = "CREDENTIAL_CHANGED";
    private static final int BCRYPT_MAX_PASSWORD_BYTES = 72;

    private final AuthIdentityRepository authIdentityRepository;
    private final AuthSessionRepository authSessionRepository;
    private final UserRepository userRepository;
    private final RoleAuthorizationService roleAuthorizationService;
    private final OpaqueTokenService opaqueTokenService;
    private final LoginRateLimiter loginRateLimiter;
    private final EmailPolicy emailPolicy;
    private final JwtTokenProvider jwtTokenProvider;
    private final PasswordEncoder passwordEncoder;
    private final ApplicationProperties applicationProperties;
    private final ProfileService profiles;
    private final String dummyPasswordHash;

    // Khởi tạo dịch vụ đăng nhập.
    public AuthService(
            AuthIdentityRepository authIdentityRepository,
            AuthSessionRepository authSessionRepository,
            UserRepository userRepository,
            RoleAuthorizationService roleAuthorizationService,
            OpaqueTokenService opaqueTokenService,
            LoginRateLimiter loginRateLimiter,
            EmailPolicy emailPolicy,
            JwtTokenProvider jwtTokenProvider,
            PasswordEncoder passwordEncoder,
            ApplicationProperties applicationProperties,
            ProfileService profiles
    ) {
        this.authIdentityRepository = authIdentityRepository;
        this.authSessionRepository = authSessionRepository;
        this.userRepository = userRepository;
        this.roleAuthorizationService = roleAuthorizationService;
        this.profiles = profiles;
        this.opaqueTokenService = opaqueTokenService;
        this.loginRateLimiter = loginRateLimiter;
        this.emailPolicy = emailPolicy;
        this.jwtTokenProvider = jwtTokenProvider;
        this.passwordEncoder = passwordEncoder;
        this.applicationProperties = applicationProperties;
        this.dummyPasswordHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    // Kiểm mật khẩu và tạo phiên.
    @Transactional
    public AuthSessionResponse login(LoginRequest request, String clientIp) {
        String normalizedEmail = emailPolicy.normalizeAndValidate(request.email());
        loginRateLimiter.assertAllowed(normalizedEmail, clientIp);

        Optional<AuthIdentity> optionalIdentity = authIdentityRepository
                .findByProviderAndEmailIgnoreCase(AuthProvider.LOCAL, normalizedEmail);
        String storedPasswordHash = optionalIdentity
                .map(AuthIdentity::getPasswordHash)
                .orElse(dummyPasswordHash);
        boolean passwordMatches = isWithinBcryptLimit(request.password())
                && storedPasswordHash != null
                && passwordEncoder.matches(request.password(), storedPasswordHash);

        if (optionalIdentity.isEmpty() || !passwordMatches) {
            loginRateLimiter.recordFailure(normalizedEmail, clientIp);
            throw invalidCredentials();
        }

        AuthIdentity identity = optionalIdentity.get();
        User user = identity.getUser();
        loginRateLimiter.clear(normalizedEmail, clientIp);
        ensureAccountCanStartSession(user);

        Instant now = Instant.now();
        identity.markUsedAt(now);
        return createNewFamilySession(user, now);
    }

    // Đổi refresh token và thu hồi phiên cũ.
    @Transactional(noRollbackFor = AuthException.class)
    public AuthSessionResponse refresh(String refreshToken) {
        Instant now = Instant.now();
        String refreshTokenHash = opaqueTokenService.hash(refreshToken);
        AuthSession currentSession = authSessionRepository
                .findByRefreshTokenHashForUpdate(refreshTokenHash)
                .orElseThrow(this::invalidRefreshToken);

        if (currentSession.getStatus() == AuthSessionStatus.COMPROMISED
                || (currentSession.getStatus() == AuthSessionStatus.REVOKED
                && ROTATED_REASON.equals(currentSession.getRevokeReason()))) {
            authSessionRepository.updateFamilyStatus(
                    currentSession.getTokenFamilyId(),
                    AuthSessionStatus.COMPROMISED,
                    now,
                    REUSE_REASON
            );
            throw new AuthException(
                    HttpStatus.UNAUTHORIZED,
                    "ERR_AUTH_REFRESH_TOKEN_REUSED",
                    "Phiên đăng nhập không còn hợp lệ. Vui lòng đăng nhập lại."
            );
        }

        if (currentSession.getStatus() != AuthSessionStatus.ACTIVE
                || !now.isBefore(currentSession.getIdleExpiresAt())
                || !now.isBefore(currentSession.getAbsoluteExpiresAt())) {
            if (currentSession.getStatus() == AuthSessionStatus.ACTIVE) {
                currentSession.expire(now);
            }
            throw invalidRefreshToken();
        }

        User user = currentSession.getUser();
        if (user.getStatus() != UserStatus.ACTIVE) {
            authSessionRepository.updateActiveFamilyStatus(
                    currentSession.getTokenFamilyId(),
                    AuthSessionStatus.ACTIVE,
                    AuthSessionStatus.REVOKED,
                    now,
                    ACCOUNT_INACTIVE_REASON
            );
            throw invalidRefreshToken();
        }

        currentSession.revoke(now, ROTATED_REASON);

        String nextRefreshToken = opaqueTokenService.generate();
        Instant nextIdleExpiration = min(
                now.plusMillis(applicationProperties.jwt().refreshTokenIdleExpirationMs()),
                currentSession.getAbsoluteExpiresAt()
        );
        AuthSession nextSession = AuthSession.create(
                user,
                currentSession.getTokenFamilyId(),
                opaqueTokenService.hash(nextRefreshToken),
                nextIdleExpiration,
                currentSession.getAbsoluteExpiresAt(),
                now
        );
        authSessionRepository.save(nextSession);

        return buildResponse(nextSession, nextRefreshToken, now);
    }

    // Thu hồi token family.
    @Transactional
    public void logout(String refreshToken) {
        String refreshTokenHash = opaqueTokenService.hash(refreshToken);
        authSessionRepository.findByRefreshTokenHashForUpdate(refreshTokenHash)
                .ifPresent(session -> authSessionRepository.updateActiveFamilyStatus(
                        session.getTokenFamilyId(),
                        AuthSessionStatus.ACTIVE,
                        AuthSessionStatus.REVOKED,
                        Instant.now(),
                        LOGOUT_REASON
                ));
    }

    // Thu hồi phiên sau đổi quyền.
    @Transactional
    public void revokeSessionsAfterPermissionChange(UUID userId) {
        revokeAllSessions(userId, "PERMISSION_CHANGED", Instant.now());
    }

    // Thu hồi phiên sau đổi mật khẩu.
    @Transactional
    public void revokeSessionsAfterCredentialChange(UUID userId, Instant now) {
        revokeAllSessions(userId, CREDENTIAL_CHANGED_REASON, now);
    }

    // Tạo phiên cho tài khoản đã xác minh.
    @Transactional
    public AuthSessionResponse createSessionForUser(UUID userId) {
        User user = userRepository.findById(userId).orElseThrow(this::invalidCredentials);
        ensureAccountCanStartSession(user);
        return createNewFamilySession(user, Instant.now());
    }

    // Thu hồi phiên đang hoạt động.
    private void revokeAllSessions(UUID userId, String reason, Instant now) {
        authSessionRepository.updateActiveUserSessions(
                userId,
                AuthSessionStatus.ACTIVE,
                AuthSessionStatus.REVOKED,
                now,
                reason
        );
    }

    // Tạo token family mới.
    private AuthSessionResponse createNewFamilySession(User user, Instant now) {
        String refreshToken = opaqueTokenService.generate();
        Instant absoluteExpiration = now.plusMillis(
                applicationProperties.jwt().refreshTokenAbsoluteExpirationMs()
        );
        Instant idleExpiration = min(
                now.plusMillis(applicationProperties.jwt().refreshTokenIdleExpirationMs()),
                absoluteExpiration
        );
        AuthSession session = AuthSession.create(
                user,
                UUID.randomUUID(),
                opaqueTokenService.hash(refreshToken),
                idleExpiration,
                absoluteExpiration,
                now
        );
        authSessionRepository.save(session);

        return buildResponse(session, refreshToken, now);
    }

    // Ký JWT và trả phiên.
    private AuthSessionResponse buildResponse(
            AuthSession session,
            String refreshToken,
            Instant now
    ) {
        User user = session.getUser();
        var profile = profiles.summaries(List.of(user.getId())).get(user.getId());
        AuthorizationSnapshot authorization = roleAuthorizationService.getSnapshot(user.getId(), now);
        String accessToken = jwtTokenProvider.generateAccessToken(
                user.getId(),
                session.getId(),
                authorization.permissionVersion(),
                now
        );

        return new AuthSessionResponse(
                accessToken,
                refreshToken,
                session.getIdleExpiresAt(),
                new AuthSessionResponse.User(
                        user.getId(),
                        user.getUsername(),
                        profile.displayName(),
                        profile.avatarUrl(),
                        authorization.roles()
                )
        );
    }

    // Kiểm độ dài mật khẩu.
    private boolean isWithinBcryptLimit(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length <= BCRYPT_MAX_PASSWORD_BYTES;
    }

    // Chọn mốc hết hạn sớm hơn.
    private Instant min(Instant first, Instant second) {
        return first.isBefore(second) ? first : second;
    }

    // Trả lỗi phiên hết hiệu lực.
    private AuthException invalidRefreshToken() {
        return new AuthException(
                HttpStatus.UNAUTHORIZED,
                "ERR_AUTH_INVALID_REFRESH_TOKEN",
                "Phiên đăng nhập đã hết hạn hoặc không còn hiệu lực. Vui lòng đăng nhập lại."
        );
    }

    // Trả lỗi đăng nhập.
    private AuthException invalidCredentials() {
        return new AuthException(
                HttpStatus.UNAUTHORIZED,
                "ERR_AUTH_INVALID_CREDENTIALS",
                "Email hoặc mật khẩu không chính xác."
        );
    }

    // Kiểm tài khoản còn hoạt động.
    private void ensureAccountCanStartSession(User user) {
        if (user.getStatus() == UserStatus.ACTIVE) {
            return;
        }
        if (user.getStatus() == UserStatus.BANNED) {
            throw new AuthException(
                    HttpStatus.FORBIDDEN,
                    "ERR_AUTH_ACCOUNT_BANNED",
                    "Tài khoản đang bị khóa. Vui lòng liên hệ hỗ trợ để biết thêm chi tiết."
            );
        }
        if (user.getStatus() == UserStatus.PENDING_DELETION) {
            throw new AuthException(
                    HttpStatus.CONFLICT,
                    "ERR_AUTH_ACCOUNT_PENDING_DELETION",
                    "Tài khoản đang trong thời gian chờ xóa. "
                            + "Vui lòng liên hệ bộ phận hỗ trợ để khôi phục."
            );
        }
        throw invalidCredentials();
    }
}
