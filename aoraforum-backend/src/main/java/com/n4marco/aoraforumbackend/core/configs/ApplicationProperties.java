package com.n4marco.aoraforumbackend.core.configs;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

import java.util.List;

@ConfigurationProperties(prefix = "app")
@Validated
public record ApplicationProperties(
        @NotNull
        @Valid
        Jwt jwt,
        @NotNull
        @Valid
        Auth auth,
        @NotNull
        @Valid
        Email email,
        @NotNull
        @Valid
        OAuth oauth,
        @NotNull
        @Valid
        Passkey passkey,
        @NotNull
        @Valid
        Cors cors,
        @NotNull
        @Valid
        R2 r2,
        @NotNull
        @Valid
        SeedAdmin seedAdmin,
        @NotNull
        @Valid
        Fcm fcm
) {

    public record Fcm(
            @NotBlank
            String projectId,
            @NotBlank
            String serviceAccountFile,
            @NotBlank
            String tokenEncryptionKey
    ) {}

    public record SeedAdmin(
            @NotBlank
            String email,
            @NotBlank
            String username,
            @NotBlank
            String password
    ) {}

    public record Jwt(
            @NotBlank
            String privateKeyBase64,
            @NotBlank
            String publicKeyBase64,
            @NotBlank
            String issuer,
            @NotBlank
            String audience,
            @Positive
            long accessTokenExpirationMs,
            @Positive
            long refreshTokenIdleExpirationMs,
            @Positive
            long refreshTokenAbsoluteExpirationMs,
            @PositiveOrZero
            long allowedClockSkewSeconds
    ) {}

    public record Auth(
            @Min(1)
            int maxLoginFailures,
            @Positive
            long loginFailureWindowMs,
            @Min(1)
            int maxOtpAttempts,
            @Min(1)
            int maxOtpSendsPerEmail,
            @Positive
            long otpEmailWindowMs,
            @Min(1)
            int maxOtpSendsPerIp,
            @Positive
            long otpIpWindowMs,
            @Positive
            long otpExpirationMs,
            @NotBlank
            String otpPepper,
            @Min(1)
            int maxPasswordChangeFailures,
            @Positive
            long passwordChangeLockMs
    ) {}

    public record Email(
            @NotBlank
            String provider,
            @NotBlank
            String from,
            String resendApiKey,
            @NotBlank
            String resendApiUrl
    ) {}

    public record OAuth(
            @Positive
            long transactionExpirationMs,
            @Positive
            long linkTicketExpirationMs,
            @NotNull
            @Valid
            OAuthProvider google
    ) {}

    public record OAuthProvider(
            @NotBlank
            String clientId,
            @NotBlank
            String jwkSetUri,
            @NotBlank
            String issuer
    ) {}

    public record Passkey(
            @NotBlank
            String rpId,
            @NotBlank
            String rpName,
            @NotEmpty
            List<@NotBlank String> allowedOrigins,
            @Positive
            long challengeExpirationMs,
            @NotBlank
            String androidPackageName,
            @NotEmpty
            List<@NotBlank String> androidSha256CertFingerprints
    ) {}

    public record Cors(
            @NotEmpty
            List<@NotBlank String> allowedOrigins
    ) {}

    public record R2(
            @NotBlank
            String accessKey,
            @NotBlank
            String secretKey,
            @NotBlank
            String endpoint,
            @NotBlank
            String bucketName,
            @NotBlank
            String publicUrl
    ) {}
}
