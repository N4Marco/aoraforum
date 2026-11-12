package com.n4marco.aoraforumbackend.modules.auth.service;

import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;
import com.n4marco.aoraforumbackend.core.service.security.OpaqueTokenService;
import com.n4marco.aoraforumbackend.modules.auth.dto.AuthSessionResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.OAuthCompleteRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.OAuthCompleteResponse;
import com.n4marco.aoraforumbackend.modules.auth.dto.OAuthLinkRequest;
import com.n4marco.aoraforumbackend.modules.auth.dto.OAuthStartResponse;
import com.n4marco.aoraforumbackend.modules.auth.entity.AuthIdentity;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthProvider;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.AuthIdentityRepository;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
public class OAuthService {

    private static final String TRANSACTION_PREFIX = "auth:oauth:transaction:";
    private static final String LINK_PREFIX = "auth:oauth:link:";
    private static final String VALUE_SEPARATOR = ".";
    private static final int BCRYPT_MAX_PASSWORD_BYTES = 72;

    private final ApplicationProperties applicationProperties;
    private final OpaqueTokenService opaqueTokenService;
    private final StringRedisTemplate redisTemplate;
    private final AuthIdentityRepository authIdentityRepository;
    private final UserRepository userRepository;
    private final AccountProvisioningService accountProvisioningService;
    private final AuthService authService;
    private final LoginRateLimiter loginRateLimiter;
    private final PasswordEncoder passwordEncoder;
    private final Map<AuthProvider, JwtDecoder> jwtDecoders = new ConcurrentHashMap<>();

    public OAuthService(
            ApplicationProperties applicationProperties,
            OpaqueTokenService opaqueTokenService,
            StringRedisTemplate redisTemplate,
            AuthIdentityRepository authIdentityRepository,
            UserRepository userRepository,
            AccountProvisioningService accountProvisioningService,
            AuthService authService,
            LoginRateLimiter loginRateLimiter,
            PasswordEncoder passwordEncoder
    ) {
        this.applicationProperties = applicationProperties;
        this.opaqueTokenService = opaqueTokenService;
        this.redisTemplate = redisTemplate;
        this.authIdentityRepository = authIdentityRepository;
        this.userRepository = userRepository;
        this.accountProvisioningService = accountProvisioningService;
        this.authService = authService;
        this.loginRateLimiter = loginRateLimiter;
        this.passwordEncoder = passwordEncoder;
    }

    // Tạo giao dịch native, ràng buộc nonce với mục đích đăng nhập hoặc liên kết tài khoản.
    public OAuthStartResponse start(AuthProvider provider) {
        return startTransaction(provider, null);
    }

    public OAuthStartResponse startLink(UUID userId, AuthProvider provider) {
        return startTransaction(provider, userId);
    }

    private OAuthStartResponse startTransaction(AuthProvider provider, UUID linkingUserId) {
        ApplicationProperties.OAuthProvider configuration = configuration(provider);
        String state = opaqueTokenService.generate();
        String nonce = opaqueTokenService.generate();
        String value = encode(provider.name())
                + VALUE_SEPARATOR + encode(nonce)
                + VALUE_SEPARATOR + encode(linkingUserId == null ? "" : linkingUserId.toString());
        redisTemplate.opsForValue().set(
                transactionKey(state), value,
                Duration.ofMillis(applicationProperties.oauth().transactionExpirationMs())
        );
        return OAuthStartResponse.from(state, nonce, configuration.clientId());
    }

    @Transactional
    public OAuthCompleteResponse complete(AuthProvider provider, OAuthCompleteRequest request) {
        OAuthProfile profile = authorize(provider, request, null);
        String subject = profile.subject();
        Optional<AuthIdentity> existingIdentity = authIdentityRepository
                .findByProviderAndProviderSubject(provider, subject);
        if (existingIdentity.isPresent()) {
            AuthIdentity identity = existingIdentity.get();
            identity.markUsedAt(Instant.now());
            return authenticated(authService.createSessionForUser(
                    identity.getUser().getId(),
                    request.installationId(),
                    request.deviceName()
            ));
        }

        String email = profile.email();
        String displayName = profile.displayName();
        Optional<User> existingUser = userRepository.findByEmailIgnoreCase(email);
        if (existingUser.isPresent()) {
            String linkTicket = issueLinkTicket(provider, subject, email, displayName);
            return OAuthCompleteResponse.from(true, linkTicket, email, null,
                    Instant.now().plusMillis(applicationProperties.oauth().linkTicketExpirationMs()));
        }

        Instant now = Instant.now();
        User user = accountProvisioningService.createOAuthAccount(
                email,
                displayName,
                provider,
                subject,
                now
        );
        return authenticated(authService.createSessionForUser(
                user.getId(),
                request.installationId(),
                request.deviceName()
        ));
    }

    @Transactional
    public void completeLink(
            UUID userId,
            AuthProvider provider,
            OAuthCompleteRequest request
    ) {
        OAuthProfile profile = authorize(provider, request, userId);
        User user = userRepository.findById(userId).orElseThrow(this::invalidOAuth);
        if (!MessageDigest.isEqual(
                user.getEmail().toLowerCase(Locale.ROOT).getBytes(StandardCharsets.UTF_8),
                profile.email().getBytes(StandardCharsets.UTF_8)
        )) {
            throw new AuthException(
                    HttpStatus.CONFLICT,
                    "ERR_AUTH_OAUTH_EMAIL_MISMATCH",
                    "Email của phương thức đăng nhập không khớp với tài khoản hiện tại."
            );
        }

        Optional<AuthIdentity> existingIdentity = authIdentityRepository
                .findByProviderAndProviderSubject(provider, profile.subject());
        if (existingIdentity.isPresent()) {
            if (!existingIdentity.get().getUser().getId().equals(userId)) {
                throw invalidOAuth();
            }
            existingIdentity.get().markUsedAt(Instant.now());
            return;
        }

        Optional<AuthIdentity> currentProvider = authIdentityRepository
                .findByUserIdAndProvider(userId, provider);
        if (currentProvider.isPresent()) {
            throw providerAlreadyLinked();
        }
        authIdentityRepository.save(AuthIdentity.oauth(
                user,
                provider,
                profile.subject(),
                Instant.now()
        ));
    }

    @Transactional
    public OAuthCompleteResponse link(
            AuthProvider provider,
            OAuthLinkRequest request,
            String clientIp
    ) {
        OAuthLinkTicket ticket = readLinkTicket(request.linkTicket());
        if (ticket.provider() != provider) {
            throw invalidOAuth();
        }
        loginRateLimiter.assertAllowed(ticket.email(), clientIp);
        User user = userRepository.findByEmailIgnoreCase(ticket.email()).orElseThrow(this::invalidOAuth);
        AuthIdentity localIdentity = authIdentityRepository
                .findByUserIdAndProvider(user.getId(), AuthProvider.LOCAL)
                .orElseThrow(() -> new AuthException(
                        HttpStatus.CONFLICT,
                        "ERR_AUTH_OAUTH_LINK_REAUTH_REQUIRED",
                        "Vui lòng đăng nhập bằng phương thức đang liên kết với tài khoản trước."
                ));
        if (request.password().getBytes(StandardCharsets.UTF_8).length > BCRYPT_MAX_PASSWORD_BYTES
                || !passwordEncoder.matches(request.password(), localIdentity.getPasswordHash())) {
            loginRateLimiter.recordFailure(ticket.email(), clientIp);
            throw new AuthException(
                    HttpStatus.UNAUTHORIZED,
                    "ERR_AUTH_INVALID_CREDENTIALS",
                    "Email hoặc mật khẩu không chính xác."
            );
        }
        loginRateLimiter.clear(ticket.email(), clientIp);
        Optional<AuthIdentity> currentProvider = authIdentityRepository
                .findByUserIdAndProvider(user.getId(), provider);
        if (currentProvider.isPresent()) {
            throw providerAlreadyLinked();
        }
        authIdentityRepository.save(AuthIdentity.oauth(
                user,
                provider,
                ticket.providerSubject(),
                Instant.now()
        ));
        redisTemplate.delete(linkKey(request.linkTicket()));
        return authenticated(authService.createSessionForUser(
                user.getId(),
                request.installationId(),
                request.deviceName()
        ));
    }

    private OAuthCompleteResponse authenticated(AuthSessionResponse session) {
        return OAuthCompleteResponse.from(false, null, null, OAuthCompleteResponse.Session.from(
                session.accessToken(), session.refreshToken(), session.tokenType(),
                session.accessTokenExpiresInSeconds(), session.refreshTokenExpiresAt(), session.installationId(),
                OAuthCompleteResponse.User.from(session.user().id(), session.user().email(),
                        session.user().username(), session.user().roles())), null);
    }

    private OAuthProfile authorize(
            AuthProvider provider,
            OAuthCompleteRequest request,
            UUID expectedLinkingUserId
    ) {
        ApplicationProperties.OAuthProvider configuration = configuration(provider);
        OAuthTransaction transaction = consumeTransaction(request.state());
        if (transaction.provider() != provider
                || !Objects.equals(transaction.linkingUserId(), expectedLinkingUserId)) {
            throw invalidOAuth();
        }
        Jwt jwt = decodeIdToken(provider, configuration, request.idToken());
        String nonce = jwt.getClaimAsString("nonce");
        if (!MessageDigest.isEqual(
                transaction.nonce().getBytes(StandardCharsets.UTF_8),
                Optional.ofNullable(nonce).orElse("").getBytes(StandardCharsets.UTF_8)
        )) {
            throw invalidOAuth();
        }

        String subject = jwt.getSubject();
        if (!StringUtils.hasText(subject)) {
            throw invalidOAuth();
        }
        String email = normalizedVerifiedEmail(jwt);
        String displayName = Optional.ofNullable(jwt.getClaimAsString("name"))
                .filter(StringUtils::hasText)
                .orElseGet(() -> email.substring(0, email.indexOf('@')));
        return new OAuthProfile(subject, email, displayName);
    }

    private Jwt decodeIdToken(
            AuthProvider provider,
            ApplicationProperties.OAuthProvider configuration,
            String idToken
    ) {
        try {
            JwtDecoder decoder = jwtDecoders.computeIfAbsent(
                    provider,
                    ignored -> createDecoder(configuration)
            );
            return decoder.decode(idToken);
        } catch (JwtException exception) {
            log.warn("OAuth ID token was rejected for provider {}", provider);
            throw invalidOAuth();
        }
    }

    private JwtDecoder createDecoder(ApplicationProperties.OAuthProvider configuration) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(configuration.jwkSetUri()).build();
        OAuth2TokenValidator<Jwt> issuerValidator = JwtValidators.createDefaultWithIssuer(
                configuration.issuer()
        );
        OAuth2TokenValidator<Jwt> audienceValidator = token -> token.getAudience()
                .contains(configuration.clientId())
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token"));
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(issuerValidator, audienceValidator));
        return decoder;
    }

    private String normalizedVerifiedEmail(Jwt jwt) {
        String email = jwt.getClaimAsString("email");
        Object rawVerified = jwt.getClaims().get("email_verified");
        boolean verified = Boolean.TRUE.equals(rawVerified)
                || "true".equalsIgnoreCase(String.valueOf(rawVerified));
        if (!StringUtils.hasText(email) || !verified || !email.contains("@")) {
            throw new AuthException(
                    HttpStatus.BAD_REQUEST,
                    "ERR_AUTH_OAUTH_EMAIL_UNAVAILABLE",
                    "Nhà cung cấp chưa trả về email đã xác minh. Vui lòng dùng cách đăng nhập khác."
            );
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String issueLinkTicket(
            AuthProvider provider,
            String providerSubject,
            String email,
            String displayName
    ) {
        String ticket = opaqueTokenService.generate();
        String value = encode(provider.name())
                + VALUE_SEPARATOR + encode(providerSubject)
                + VALUE_SEPARATOR + encode(email)
                + VALUE_SEPARATOR + encode(displayName);
        redisTemplate.opsForValue().set(
                linkKey(ticket),
                value,
                Duration.ofMillis(applicationProperties.oauth().linkTicketExpirationMs())
        );
        return ticket;
    }

    private OAuthTransaction consumeTransaction(String state) {
        String raw = redisTemplate.opsForValue().getAndDelete(transactionKey(state));
        return parseTransaction(raw);
    }

    private OAuthTransaction parseTransaction(String raw) {
        String[] fields = split(raw, 3);
        try {
            String linkingUserId = decode(fields[2]);
            return new OAuthTransaction(
                    AuthProvider.valueOf(decode(fields[0])),
                    decode(fields[1]),
                    linkingUserId.isBlank() ? null : UUID.fromString(linkingUserId)
            );
        } catch (RuntimeException exception) {
            throw invalidOAuth();
        }
    }

    private OAuthLinkTicket readLinkTicket(String ticket) {
        String raw = redisTemplate.opsForValue().get(linkKey(ticket));
        String[] fields = split(raw, 4);
        try {
            return new OAuthLinkTicket(
                    AuthProvider.valueOf(decode(fields[0])),
                    decode(fields[1]),
                    decode(fields[2]),
                    decode(fields[3])
            );
        } catch (RuntimeException exception) {
            throw invalidOAuth();
        }
    }

    private String[] split(String raw, int expectedParts) {
        if (!StringUtils.hasText(raw)) {
            throw invalidOAuth();
        }
        String[] parts = raw.split("\\.", -1);
        if (parts.length != expectedParts) {
            throw invalidOAuth();
        }
        return parts;
    }

    private String transactionKey(String state) {
        return TRANSACTION_PREFIX + opaqueTokenService.hash(state);
    }

    private String linkKey(String ticket) {
        return LINK_PREFIX + opaqueTokenService.hash(ticket);
    }

    private String encode(String value) {
        return Base64.getUrlEncoder().withoutPadding()
                .encodeToString(value.getBytes(StandardCharsets.UTF_8));
    }

    private String decode(String value) {
        return new String(Base64.getUrlDecoder().decode(value), StandardCharsets.UTF_8);
    }

    private ApplicationProperties.OAuthProvider configuration(AuthProvider provider) {
        return switch (provider) {
            case GOOGLE -> applicationProperties.oauth().google();
            case LOCAL -> throw invalidOAuth();
        };
    }

    private AuthException invalidOAuth() {
        return new AuthException(
                HttpStatus.UNAUTHORIZED,
                "ERR_AUTH_OAUTH_FAILED",
                "Không thể xác minh đăng nhập. Vui lòng thử lại hoặc chọn cách khác."
        );
    }

    private AuthException providerAlreadyLinked() {
        return new AuthException(
                HttpStatus.CONFLICT,
                "ERR_AUTH_OAUTH_PROVIDER_ALREADY_LINKED",
                "Tài khoản đã liên kết với một tài khoản khác của nhà cung cấp này."
        );
    }

    private record OAuthTransaction(
            AuthProvider provider,
            String nonce,
            UUID linkingUserId
    ) {}

    private record OAuthProfile(
            String subject,
            String email,
            String displayName
    ) {}

    private record OAuthLinkTicket(
            AuthProvider provider,
            String providerSubject,
            String email,
            String displayName
    ) {}
}
