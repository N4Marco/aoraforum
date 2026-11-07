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
@Table(name = "user_devices")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserDevice {
    public void anonymize() {
        label = null;
        installationId = "deleted-" + id;
    }

    private static final String ANDROID_PLATFORM = "ANDROID";

    @Id
    @UuidGenerator
    @Column(nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "installation_id", nullable = false, length = 255)
    private String installationId;

    @Column(nullable = false, length = 20)
    private String platform;

    @Column(length = 100)
    private String label;

    @Column(name = "last_seen_at", nullable = false)
    private Instant lastSeenAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    private UserDevice(User user, String installationId, String label, Instant now) {
        this.user = user;
        this.installationId = installationId;
        this.platform = ANDROID_PLATFORM;
        this.label = label;
        this.lastSeenAt = now;
        this.createdAt = now;
    }

    public static UserDevice create(User user, String installationId, String label, Instant now) {
        return new UserDevice(user, installationId, label, now);
    }

    public void markSeen(String deviceName, Instant now) {
        if (deviceName != null) {
            this.label = deviceName;
        }
        this.lastSeenAt = now;
    }
}
