package com.n4marco.aoraforumbackend.modules.auth.entity;

import com.n4marco.aoraforumbackend.modules.auth.enums.AuthSessionStatus;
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
@Table(name = "auth_sessions")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AuthSession {

    @Id
    @UuidGenerator
    @Column(nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "device_id", nullable = false)
    private UserDevice device;

    @Column(name = "token_family_id", nullable = false, updatable = false)
    private UUID tokenFamilyId;

    @Column(name = "refresh_token_hash", nullable = false, unique = true, length = 255, updatable = false)
    private String refreshTokenHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private AuthSessionStatus status;

    @Column(name = "idle_expires_at", nullable = false)
    private Instant idleExpiresAt;

    @Column(name = "absolute_expires_at", nullable = false, updatable = false)
    private Instant absoluteExpiresAt;

    @Column(name = "last_used_at", nullable = false)
    private Instant lastUsedAt;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    @Column(name = "revoke_reason", length = 255)
    private String revokeReason;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    private AuthSession(
            User user,
            UserDevice device,
            UUID tokenFamilyId,
            String refreshTokenHash,
            Instant idleExpiresAt,
            Instant absoluteExpiresAt,
            Instant now
    ) {
        this.user = user;
        this.device = device;
        this.tokenFamilyId = tokenFamilyId;
        this.refreshTokenHash = refreshTokenHash;
        this.status = AuthSessionStatus.ACTIVE;
        this.idleExpiresAt = idleExpiresAt;
        this.absoluteExpiresAt = absoluteExpiresAt;
        this.lastUsedAt = now;
        this.createdAt = now;
    }

    /** Tạo một session ACTIVE mới; refresh token truyền vào đây luôn là giá trị đã được băm. */
    public static AuthSession create(
            User user,
            UserDevice device,
            UUID tokenFamilyId,
            String refreshTokenHash,
            Instant idleExpiresAt,
            Instant absoluteExpiresAt,
            Instant now
    ) {
        return new AuthSession(
                user,
                device,
                tokenFamilyId,
                refreshTokenHash,
                idleExpiresAt,
                absoluteExpiresAt,
                now
        );
    }

    /** Thu hồi session do rotation, logout hoặc một quyết định bảo mật. */
    public void revoke(Instant now, String reason) {
        this.status = AuthSessionStatus.REVOKED;
        this.revokedAt = now;
        this.revokeReason = reason;
        this.lastUsedAt = now;
    }

    /** Đánh dấu session hết hạn khi vượt idle expiration hoặc absolute expiration. */
    public void expire(Instant now) {
        this.status = AuthSessionStatus.EXPIRED;
        this.revokedAt = now;
        this.revokeReason = "EXPIRED";
        this.lastUsedAt = now;
    }
}
