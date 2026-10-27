package com.n4marco.aoraforumbackend.modules.auth.entity;

import com.n4marco.aoraforumbackend.modules.auth.enums.AuthProvider;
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
@Table(name = "auth_identities")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AuthIdentity {

    @Id
    @UuidGenerator
    @Column(nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AuthProvider provider;

    @Column(name = "provider_subject", nullable = false, length = 320)
    private String providerSubject;

    @Column(name = "password_hash", length = 255)
    private String passwordHash;

    @Column(name = "verified_at")
    private Instant verifiedAt;

    @Column(name = "linked_at", nullable = false, updatable = false)
    private Instant linkedAt;

    @Column(name = "last_used_at")
    private Instant lastUsedAt;

    private AuthIdentity(
            User user,
            AuthProvider provider,
            String providerSubject,
            String passwordHash,
            Instant verifiedAt,
            Instant linkedAt
    ) {
        this.user = user;
        this.provider = provider;
        this.providerSubject = providerSubject;
        this.passwordHash = passwordHash;
        this.verifiedAt = verifiedAt;
        this.linkedAt = linkedAt;
    }

    public static AuthIdentity local(User user, String email, String passwordHash, Instant now) {
        return new AuthIdentity(user, AuthProvider.LOCAL, email, passwordHash, now, now);
    }

    public static AuthIdentity oauth(
            User user,
            AuthProvider provider,
            String providerSubject,
            Instant now
    ) {
        if (provider == AuthProvider.LOCAL) {
            throw new IllegalArgumentException("LOCAL identity requires a password");
        }
        return new AuthIdentity(user, provider, providerSubject, null, now, now);
    }

    public void markUsedAt(Instant usedAt) {
        this.lastUsedAt = usedAt;
    }

    public void changePassword(String passwordHash, Instant changedAt) {
        if (provider != AuthProvider.LOCAL) {
            throw new IllegalStateException("Only LOCAL identity has a password");
        }
        this.passwordHash = passwordHash;
        this.verifiedAt = changedAt;
        this.lastUsedAt = changedAt;
    }
}
