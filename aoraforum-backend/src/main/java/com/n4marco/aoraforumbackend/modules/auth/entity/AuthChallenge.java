package com.n4marco.aoraforumbackend.modules.auth.entity;

import com.n4marco.aoraforumbackend.modules.auth.enums.AuthChallengePurpose;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.UuidGenerator;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "auth_challenges")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AuthChallenge {

    @Id
    @UuidGenerator
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(name = "transaction_token_hash", nullable = false, unique = true, length = 64, updatable = false)
    private String transactionTokenHash;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "provisional_user_id")
    private UUID provisionalUserId;

    @Column(name = "destination_hash", length = 255)
    private String destinationHash;

    @Column(length = 320)
    private String destination;

    @Column(length = 50)
    private String username;

    @Column(name = "password_hash", length = 255)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private AuthChallengePurpose purpose;

    @Column(name = "secret_hash", nullable = false, length = 255)
    private String secretHash;

    @Column(name = "request_json", columnDefinition = "text")
    private String requestJson;

    @Column(nullable = false)
    private int attempts;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(name = "consumed_at")
    private Instant consumedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    private AuthChallenge(
            String transactionTokenHash,
            User user,
            UUID provisionalUserId,
            String destinationHash,
            String destination,
            String username,
            String passwordHash,
            AuthChallengePurpose purpose,
            String secretHash,
            String requestJson,
            Instant expiresAt,
            Instant now
    ) {
        this.transactionTokenHash = transactionTokenHash;
        this.user = user;
        this.provisionalUserId = provisionalUserId;
        this.destinationHash = destinationHash;
        this.destination = destination;
        this.username = username;
        this.passwordHash = passwordHash;
        this.purpose = purpose;
        this.secretHash = secretHash;
        this.requestJson = requestJson;
        this.attempts = 0;
        this.expiresAt = expiresAt;
        this.createdAt = now;
    }

    public static AuthChallenge create(
            String transactionTokenHash,
            User user,
            UUID provisionalUserId,
            String destinationHash,
            String destination,
            String username,
            String passwordHash,
            AuthChallengePurpose purpose,
            String secretHash,
            String requestJson,
            Instant expiresAt,
            Instant now
    ) {
        return new AuthChallenge(
                transactionTokenHash,
                user,
                provisionalUserId,
                destinationHash,
                destination,
                username,
                passwordHash,
                purpose,
                secretHash,
                requestJson,
                expiresAt,
                now
        );
    }

    public boolean isUsableAt(Instant now) {
        return consumedAt == null && now.isBefore(expiresAt);
    }

    public void recordFailedAttempt() {
        this.attempts += 1;
    }

    public void consume(Instant now) {
        this.consumedAt = now;
    }
}
