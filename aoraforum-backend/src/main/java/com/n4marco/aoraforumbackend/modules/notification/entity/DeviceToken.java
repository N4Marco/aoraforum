package com.n4marco.aoraforumbackend.modules.notification.entity;

import com.n4marco.aoraforumbackend.modules.auth.entity.UserDevice;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "device_tokens")
@Getter
@NoArgsConstructor
public class DeviceToken {

    @Id
    private UUID id = UUID.randomUUID();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "device_id", nullable = false)
    private UserDevice device;

    @Column(name = "encrypted_token", nullable = false)
    private String encryptedToken;

    @Column(name = "token_hash", nullable = false)
    private String tokenHash;

    private String status = "ACTIVE";

    @Column(name = "last_seen_at")
    private Instant lastSeenAt;

    @Column(name = "created_at")
    private Instant createdAt = Instant.now();

    @Column(name = "disabled_at")
    private Instant disabledAt;

    public void register(UserDevice device, String hash, String encrypted) {
        this.device = device;
        tokenHash = hash;
        encryptedToken = encrypted;
        status = "ACTIVE";
        lastSeenAt = Instant.now();
        disabledAt = null;
    }

    public void disable(boolean invalid) {
        status = invalid ? "INVALID" : "DISABLED";
        disabledAt = Instant.now();
    }
}
