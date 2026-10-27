package com.n4marco.aoraforumbackend.modules.auth.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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
@Table(name = "passkey_credentials")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PasskeyCredential {

    @Id
    @UuidGenerator
    @Column(nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "credential_id", nullable = false, unique = true, columnDefinition = "bytea")
    private byte[] credentialId;

    @Column(name = "public_key", nullable = false, columnDefinition = "bytea")
    private byte[] publicKey;

    @Column(name = "user_handle", nullable = false, columnDefinition = "bytea")
    private byte[] userHandle;

    @Column(name = "sign_count", nullable = false)
    private long signCount;

    @Column(name = "backup_eligible")
    private Boolean backupEligible;

    @Column(name = "backup_state")
    private Boolean backupState;

    @Column(name = "transports", nullable = false, columnDefinition = "text[]")
    private String[] transports;

    @Column(name = "display_name", length = 100)
    private String displayName;

    @Column(name = "last_used_at")
    private Instant lastUsedAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    private PasskeyCredential(
            User user,
            byte[] credentialId,
            byte[] publicKey,
            byte[] userHandle,
            long signCount,
            Boolean backupEligible,
            Boolean backupState,
            String[] transports,
            String displayName,
            Instant now
    ) {
        this.user = user;
        this.credentialId = credentialId;
        this.publicKey = publicKey;
        this.userHandle = userHandle;
        this.signCount = signCount;
        this.backupEligible = backupEligible;
        this.backupState = backupState;
        this.transports = transports;
        this.displayName = displayName;
        this.createdAt = now;
    }

    public static PasskeyCredential create(
            User user,
            byte[] credentialId,
            byte[] publicKey,
            byte[] userHandle,
            long signCount,
            Boolean backupEligible,
            Boolean backupState,
            String[] transports,
            String displayName,
            Instant now
    ) {
        return new PasskeyCredential(
                user,
                credentialId,
                publicKey,
                userHandle,
                signCount,
                backupEligible,
                backupState,
                transports,
                displayName,
                now
        );
    }

    public void recordUse(long nextSignCount, Boolean nextBackupState, Instant now) {
        this.signCount = nextSignCount;
        this.backupState = nextBackupState;
        this.lastUsedAt = now;
    }
}
