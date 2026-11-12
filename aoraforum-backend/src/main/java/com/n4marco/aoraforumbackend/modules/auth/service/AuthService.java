package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;
import com.n4marco.aoraforumbackend.core.security.JwtTokenProvider;
import com.n4marco.aoraforumbackend.integration.mail.validation.EmailPolicy;
import com.n4marco.aoraforumbackend.core.service.security.OpaqueTokenService;
import com.n4marco.aoraforumbackend.modules.auth.dto.AuthSessionResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.LoginRequest;
import com.n4marco.aoraforumbackend.modules.auth.entity.AuthIdentity;
import com.n4marco.aoraforumbackend.modules.auth.entity.AuthSession;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.entity.UserDevice;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthProvider;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthSessionStatus;
import com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthIdentityRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthSessionRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserDeviceRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import com.n4marco.aoraforumbackend.modules.notification.entity.Notification;
import com.n4marco.aoraforumbackend.modules.notification.repository.DeviceTokenRepository;
import com.n4marco.aoraforumbackend.modules.notification.repository.NotificationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class AuthService {

    private static final String ROTATED_REASON = "ROTATED";
    private static final String LOGOUT_REASON = "LOGOUT";
    private static final String REUSE_REASON = "REFRESH_TOKEN_REUSE";
    private static final String ACCOUNT_INACTIVE_REASON = "ACCOUNT_INACTIVE";
    private static final String CREDENTIAL_CHANGED_REASON = "CREDENTIAL_CHANGED";
    private static final String LOGOUT_ALL_REASON = "LOGOUT_ALL";
    private static final int BCRYPT_MAX_PASSWORD_BYTES = 72;

    private final AuthIdentityRepository authIdentityRepository;
    private final UserDeviceRepository userDeviceRepository;
    private final AuthSessionRepository authSessionRepository;
    private final UserRepository userRepository;
    private final RoleAuthorizationService roleAuthorizationService;
    private final OpaqueTokenService opaqueTokenService;
    private final LoginRateLimiter loginRateLimiter;
    private final EmailPolicy emailPolicy;
    private final JwtTokenProvider jwtTokenProvider;
    private final PasswordEncoder passwordEncoder;
    private final ApplicationProperties applicationProperties;
    private final DeviceTokenRepository deviceTokens;
    private final NotificationRepository notifications;
    private final String dummyPasswordHash;

    public AuthService(
            AuthIdentityRepository authIdentityRepository,
            UserDeviceRepository userDeviceRepository,
            AuthSessionRepository authSessionRepository,
            UserRepository userRepository,
            RoleAuthorizationService roleAuthorizationService,
            OpaqueTokenService opaqueTokenService,
            LoginRateLimiter loginRateLimiter,
            EmailPolicy emailPolicy,
            JwtTokenProvider jwtTokenProvider,
            PasswordEncoder passwordEncoder,
            ApplicationProperties applicationProperties,
            DeviceTokenRepository deviceTokens,
            NotificationRepository notifications
    ) {
        this.authIdentityRepository = authIdentityRepository;
        this.userDeviceRepository = userDeviceRepository;
        this.authSessionRepository = authSessionRepository;
        this.userRepository = userRepository;
        this.roleAuthorizationService = roleAuthorizationService;
        this.opaqueTokenService = opaqueTokenService;
        this.loginRateLimiter = loginRateLimiter;
        this.emailPolicy = emailPolicy;
        this.jwtTokenProvider = jwtTokenProvider;
        this.passwordEncoder = passwordEncoder;
        this.applicationProperties = applicationProperties;
        this.deviceTokens = deviceTokens;
        this.notifications = notifications;
        this.dummyPasswordHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    /**
     * Đăng nhập bằng email và mật khẩu.
     *
     * <p>Luồng xử lý: kiểm tra rate limit, xác thực mật khẩu bằng BCrypt, kiểm tra trạng thái
     * tài khoản, ghi nhận thiết bị rồi tạo một token family mới. Access token chỉ được tạo sau
     * khi session đã được lưu thành công.</p>
     */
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
        String installationId = request.installationId() == null || request.installationId().isBlank()
                ? UUID.randomUUID().toString()
                : request.installationId().trim();
        String deviceName = request.deviceName() == null || request.deviceName().isBlank()
                ? null
                : request.deviceName().trim();

        UserDevice device = getOrCreateDevice(
                user,
                installationId,
                deviceName
        );

        return createNewFamilySession(user, device, now);
    }

    /**
     * Đổi refresh token hiện tại lấy một cặp access/refresh token mới.
     *
     * <p>Mỗi refresh token chỉ được dùng một lần. Token cũ được đánh dấu {@code REVOKED} và
     * token mới vẫn thuộc cùng token family. Nếu token cũ bị dùng lại, toàn bộ family chuyển
     * sang {@code COMPROMISED}. Transaction không rollback với {@link AuthException} để các
     * trạng thái thu hồi/compromised vẫn được ghi xuống cơ sở dữ liệu trước khi trả lỗi.</p>
     */
    @Transactional(noRollbackFor = AuthException.class)
    public AuthSessionResponse refresh(String refreshToken) {
        Instant now = Instant.now();
        String refreshTokenHash = opaqueTokenService.hash(refreshToken);
        AuthSession currentSession = authSessionRepository
                .findByRefreshTokenHashForUpdate(refreshTokenHash)
                .orElseThrow(this::invalidRefreshToken);

        if (currentSession.getStatus() == AuthSessionStatus.REVOKED
                || currentSession.getStatus() == AuthSessionStatus.COMPROMISED) {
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
                currentSession.getDevice(),
                currentSession.getTokenFamilyId(),
                opaqueTokenService.hash(nextRefreshToken),
                nextIdleExpiration,
                currentSession.getAbsoluteExpiresAt(),
                now
        );
        authSessionRepository.save(nextSession);

        return buildResponse(nextSession, nextRefreshToken, now);
    }

    /**
     * Đăng xuất thiết bị hiện tại bằng cách thu hồi mọi session còn hoạt động trong token family.
     * Token không tồn tại vẫn được xem là đã đăng xuất để endpoint có tính idempotent.
     */
    @Transactional
    public void logout(String refreshToken) {
        String refreshTokenHash = opaqueTokenService.hash(refreshToken);
        authSessionRepository.findByRefreshTokenHashForUpdate(refreshTokenHash)
                .ifPresent(session -> {
                    deviceTokens.findByDeviceIdAndStatus(session.getDevice().getId(), "ACTIVE")
                            .forEach(token -> token.disable(false));
                    authSessionRepository.updateActiveFamilyStatus(
                        session.getTokenFamilyId(),
                        AuthSessionStatus.ACTIVE,
                        AuthSessionStatus.REVOKED,
                        Instant.now(),
                        LOGOUT_REASON
                    );
                });
    }

    @Transactional
    public void logoutAll(UUID userId) {
        revokeAllSessions(userId, LOGOUT_ALL_REASON, Instant.now());
        deviceTokens.findByDeviceUserIdAndStatus(userId, "ACTIVE").forEach(token -> token.disable(false));
    }

    @Transactional
    public void revokeSessionsAfterPermissionChange(UUID userId) {
        revokeAllSessions(userId, "PERMISSION_CHANGED", Instant.now());
        notifications.save(Notification.moderation(userId, UUID.randomUUID(), "PERMISSION_CHANGED", Map.of()));
    }

    @Transactional
    public void revokeSessionsAfterCredentialChange(UUID userId, Instant now) {
        revokeAllSessions(userId, CREDENTIAL_CHANGED_REASON, now);
        notifications.save(Notification.moderation(userId, UUID.randomUUID(), "SECURITY_EVENT",
                Map.of("title", "Thông tin bảo mật đã thay đổi", "body", "Thông tin đăng nhập của bạn vừa được thay đổi.")));
    }

    @Transactional
    public AuthSessionResponse createSessionForUser(
            UUID userId,
            String installationId,
            String deviceName
    ) {
        User user = userRepository.findById(userId).orElseThrow(this::invalidCredentials);
        ensureAccountCanStartSession(user);
        Instant now = Instant.now();
        String normalizedInstallationId = installationId == null || installationId.isBlank()
                ? UUID.randomUUID().toString()
                : installationId.trim();
        String normalizedDeviceName = deviceName == null || deviceName.isBlank()
                ? null
                : deviceName.trim();
        UserDevice device = getOrCreateDevice(
                user,
                normalizedInstallationId,
                normalizedDeviceName
        );
        return createNewFamilySession(user, device, now);
    }

    private void revokeAllSessions(UUID userId, String reason, Instant now) {
        authSessionRepository.updateActiveUserSessions(
                userId,
                AuthSessionStatus.ACTIVE,
                AuthSessionStatus.REVOKED,
                now,
                reason
        );
    }

    /**
     * Khóa và cập nhật thiết bị đã biết, hoặc tạo bản ghi mới cho installation ID lần đầu xuất hiện.
     */
    private UserDevice getOrCreateDevice(
            User user,
            String installationId,
            String deviceName
    ) {
        return userDeviceRepository.findForUpdate(user.getId(), installationId)
                .map(device -> {
                    device.updateLabel(deviceName);
                    return device;
                })
                .orElseGet(() -> {
                    if (!userDeviceRepository.findByUserId(user.getId()).isEmpty()) {
                        notifications.save(Notification.moderation(user.getId(), UUID.randomUUID(), "SECURITY_EVENT",
                                Map.of("title", "Đăng nhập trên thiết bị mới", "body", "Tài khoản của bạn vừa đăng nhập trên một thiết bị mới.")));
                    }
                    return userDeviceRepository.save(UserDevice.create(user, installationId, deviceName));
                });
    }

    /**
     * Tạo phiên đầu tiên của một token family với hạn không hoạt động và hạn tuyệt đối.
     */
    private AuthSessionResponse createNewFamilySession(User user, UserDevice device, Instant now) {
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
                device,
                UUID.randomUUID(),
                opaqueTokenService.hash(refreshToken),
                idleExpiration,
                absoluteExpiration,
                now
        );
        authSessionRepository.save(session);

        return buildResponse(session, refreshToken, now);
    }

    /**
     * Snapshot quyền hiện hành của người dùng, ký access JWT và trả refresh token dạng raw.
     * CSDL chỉ lưu hash của refresh token, không lưu giá trị raw.
     */
    private AuthSessionResponse buildResponse(
            AuthSession session,
            String refreshToken,
            Instant now
    ) {
        User user = session.getUser();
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
                session.getDevice().getInstallationId(),
                new AuthSessionResponse.User(
                        user.getId(),
                        user.getUsername(),
                        authorization.roles()
                )
        );
    }

    private boolean isWithinBcryptLimit(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length <= BCRYPT_MAX_PASSWORD_BYTES;
    }

    private Instant min(Instant first, Instant second) {
        return first.isBefore(second) ? first : second;
    }

    private AuthException invalidRefreshToken() {
        return new AuthException(
                HttpStatus.UNAUTHORIZED,
                "ERR_AUTH_INVALID_REFRESH_TOKEN",
                "Phiên đăng nhập đã hết hạn hoặc không còn hiệu lực. Vui lòng đăng nhập lại."
        );
    }

    private AuthException invalidCredentials() {
        return new AuthException(
                HttpStatus.UNAUTHORIZED,
                "ERR_AUTH_INVALID_CREDENTIALS",
                "Email hoặc mật khẩu không chính xác."
        );
    }

    /**
     * Chỉ tài khoản ACTIVE được tạo phiên mới; các trạng thái còn lại trả thông báo nghiệp vụ phù hợp.
     */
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
