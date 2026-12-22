package com.n4marco.aoraforumbackend.modules.auth.service.oauth;

import com.n4marco.aoraforumbackend.core.config.ApplicationProperties;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthProvider;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.model.OAuthProfile;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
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
import org.springframework.util.StringUtils;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
public class OAuthIdTokenVerifier {

    private final Map<AuthProvider, JwtDecoder> jwtDecoders = new ConcurrentHashMap<>();

    public OAuthProfile verify(
            AuthProvider provider,
            ApplicationProperties.OAuthProvider configuration,
            String idToken,
            String expectedNonce
    ) {
        Jwt jwt = decodeIdToken(provider, configuration, idToken);
        String nonce = jwt.getClaimAsString("nonce");
        if (!MessageDigest.isEqual(
                expectedNonce.getBytes(StandardCharsets.UTF_8),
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

    private AuthException invalidOAuth() {
        return new AuthException(
                HttpStatus.UNAUTHORIZED,
                "ERR_AUTH_OAUTH_FAILED",
                "Không thể xác minh đăng nhập. Vui lòng thử lại hoặc chọn cách khác."
        );
    }
}
