package com.n4marco.aoraforumbackend.core.security;

import com.n4marco.aoraforumbackend.core.configs.ApplicationProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtParser;
import io.jsonwebtoken.Jwts;
import org.springframework.stereotype.Component;

import java.security.KeyFactory;
import java.security.PrivateKey;
import java.security.PublicKey;
import java.security.spec.PKCS8EncodedKeySpec;
import java.security.spec.X509EncodedKeySpec;
import java.time.Instant;
import java.util.Base64;
import java.util.Date;
import java.util.UUID;

@Component
public class JwtTokenProvider {

    private static final String SESSION_ID_CLAIM = "sessionId";
    private static final String PERMISSION_VERSION_CLAIM = "permissionVersion";

    private final PrivateKey privateKey;
    private final JwtParser jwtParser;
    private final String issuer;
    private final String audience;
    private final long accessTokenExpirationMs;

    public JwtTokenProvider(ApplicationProperties applicationProperties) {
        ApplicationProperties.Jwt jwtProperties = applicationProperties.jwt();
        this.privateKey = parsePrivateKey(jwtProperties.privateKeyBase64());
        PublicKey publicKey = parsePublicKey(jwtProperties.publicKeyBase64());
        this.issuer = requireText(jwtProperties.issuer(), "JWT issuer");
        this.audience = requireText(jwtProperties.audience(), "JWT audience");
        this.accessTokenExpirationMs = requirePositive(
                jwtProperties.accessTokenExpirationMs(),
                "JWT access token expiration"
        );
        this.jwtParser = Jwts.parser()
                .verifyWith(publicKey)
                .requireIssuer(issuer)
                .requireAudience(audience)
                .clockSkewSeconds(requireNonNegative(
                        jwtProperties.allowedClockSkewSeconds(),
                        "JWT allowed clock skew"
                ))
                .build();
    }

    /**
     * Ký access token bằng private RSA key với các claim tối thiểu theo đặc tả.
     * Token không chứa hồ sơ hoặc toàn bộ danh sách quyền để tránh dữ liệu quyền bị cũ.
     */
    public String generateAccessToken(
            UUID userId,
            UUID sessionId,
            long permissionVersion,
            Instant issuedAt
    ) {
        Instant expiresAt = issuedAt.plusMillis(accessTokenExpirationMs);

        return Jwts.builder()
                .issuer(issuer)
                .subject(userId.toString())
                .audience()
                .single(audience)
                .issuedAt(Date.from(issuedAt))
                .notBefore(Date.from(issuedAt))
                .expiration(Date.from(expiresAt))
                .id(UUID.randomUUID().toString())
                .claim(SESSION_ID_CLAIM, sessionId.toString())
                .claim(PERMISSION_VERSION_CLAIM, permissionVersion)
                .signWith(privateKey, Jwts.SIG.RS256)
                .compact();
    }

    /**
     * Xác minh chữ ký, issuer, audience và thời gian của JWT, sau đó lấy các claim mà auth filter cần.
     * Mọi token thiếu claim bắt buộc đều bị từ chối.
     */
    public AccessTokenClaims parseAccessToken(String token) {
        Claims claims = jwtParser.parseSignedClaims(token).getPayload();
        if (claims.getIssuedAt() == null
                || claims.getNotBefore() == null
                || claims.getExpiration() == null
                || claims.getId() == null
                || claims.getId().isBlank()) {
            throw new IllegalArgumentException("JWT is missing required registered claims");
        }

        UUID userId = UUID.fromString(requireClaimText(claims.getSubject(), "subject"));
        UUID sessionId = UUID.fromString(requireClaimText(
                claims.get(SESSION_ID_CLAIM, String.class),
                SESSION_ID_CLAIM
        ));

        Object rawPermissionVersion = claims.get(PERMISSION_VERSION_CLAIM);
        if (!(rawPermissionVersion instanceof Number number)) {
            throw new IllegalArgumentException("JWT permissionVersion claim is missing or invalid");
        }

        return new AccessTokenClaims(userId, sessionId, number.longValue());
    }

    public long getAccessTokenExpiresInSeconds() {
        return Math.max(1L, accessTokenExpirationMs / 1_000L);
    }

    private PrivateKey parsePrivateKey(String encodedKey) {
        try {
            byte[] keyBytes = Base64.getDecoder().decode(normalizeKey(encodedKey));
            return KeyFactory.getInstance("RSA").generatePrivate(new PKCS8EncodedKeySpec(keyBytes));
        } catch (Exception exception) {
            throw new IllegalStateException("Invalid PKCS#8 RSA private key configuration", exception);
        }
    }

    private PublicKey parsePublicKey(String encodedKey) {
        try {
            byte[] keyBytes = Base64.getDecoder().decode(normalizeKey(encodedKey));
            return KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(keyBytes));
        } catch (Exception exception) {
            throw new IllegalStateException("Invalid X.509 RSA public key configuration", exception);
        }
    }

    private String normalizeKey(String encodedKey) {
        return requireText(encodedKey, "RSA key")
                .replace("-----BEGIN PRIVATE KEY-----", "")
                .replace("-----END PRIVATE KEY-----", "")
                .replace("-----BEGIN PUBLIC KEY-----", "")
                .replace("-----END PUBLIC KEY-----", "")
                .replaceAll("\\s", "");
    }

    private String requireText(String value, String propertyName) {
        if (value == null || value.isBlank()) {
            throw new IllegalStateException(propertyName + " configuration must not be blank");
        }
        return value.trim();
    }

    private long requirePositive(long value, String propertyName) {
        if (value <= 0L) {
            throw new IllegalStateException(propertyName + " must be greater than zero");
        }
        return value;
    }

    private long requireNonNegative(long value, String propertyName) {
        if (value < 0L) {
            throw new IllegalStateException(propertyName + " must not be negative");
        }
        return value;
    }

    private String requireClaimText(String value, String claimName) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("JWT " + claimName + " claim is missing or invalid");
        }
        return value;
    }
}
