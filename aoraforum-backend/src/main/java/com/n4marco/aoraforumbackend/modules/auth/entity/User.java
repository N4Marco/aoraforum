package com.n4marco.aoraforumbackend.modules.auth.entity;

import com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "users")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @Column(nullable = false, length = 320)
    private String email;

    @Column(nullable = false, length = 50)
    private String username;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 32)
    private UserStatus status;

    @Column(name = "email_verified_at")
    private Instant emailVerifiedAt;

    @Column(name = "registered_at", nullable = false, updatable = false)
    private Instant registeredAt;

    @Column(name = "pending_deletion_at")
    private Instant pendingDeletionAt;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    private User(UUID id, String email, String username, Instant now) {
        this.id = id;
        this.email = email;
        this.username = username;
        this.status = UserStatus.ACTIVE;
        this.emailVerifiedAt = now;
        this.registeredAt = now;
    }

    public static User createVerified(UUID id, String email, String username, Instant now) {
        return new User(id, email, username, now);
    }

    public void changeUsername(String username) {
        this.username = username;
    }

    public void requestDeletion(Instant now) {
        status = UserStatus.PENDING_DELETION;
        pendingDeletionAt = now;
    }

    public void restore() {
        status = UserStatus.ACTIVE;
        pendingDeletionAt = null;
    }

    public void anonymize(Instant now) {
        email = "deleted-" + id + "@invalid.example";
        username = "deleted_" + id;
        emailVerifiedAt = null;
        status = UserStatus.DELETED;
        deletedAt = now;
    }
}
