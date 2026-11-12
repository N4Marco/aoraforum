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

    @Id
    @UuidGenerator
    @Column(nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "installation_id", nullable = false, length = 255)
    private String installationId;

    @Column(length = 100)
    private String label;

    private UserDevice(User user, String installationId, String label) {
        this.user = user;
        this.installationId = installationId;
        this.label = label;
    }

    public static UserDevice create(User user, String installationId, String label) {
        return new UserDevice(user, installationId, label);
    }

    public void updateLabel(String deviceName) {
        if (deviceName != null) {
            this.label = deviceName;
        }
    }
}
