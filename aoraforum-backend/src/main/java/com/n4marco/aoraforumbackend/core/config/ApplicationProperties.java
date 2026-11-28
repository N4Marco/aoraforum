package com.n4marco.aoraforumbackend.core.config;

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
        Cors cors,
        @NotNull
        @Valid
        R2 r2,
        @NotNull
        @Valid
        SeedAdmin seedAdmin
) {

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
            String otpPepper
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

    public record Cors(
            @NotEmpty
            List<@NotBlank String> allowedOrigins
    ) {}

    public record R2(
            String accessKey,
            String secretKey,
            String endpoint,
            String bucketName,
            String publicUrl
    ) {}
}
