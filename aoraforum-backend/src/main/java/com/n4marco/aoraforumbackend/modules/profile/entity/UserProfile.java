package com.n4marco.aoraforumbackend.modules.profile.entity;

import com.n4marco.aoraforumbackend.integration.media.entity.MediaAsset;
import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "user_profiles")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserProfile {
    @Id
    @Column(name = "user_id")
    private UUID userId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "display_name", nullable = false, length = 100)
    private String displayName;

    @Column(length = 500)
    private String bio;

    @Column(name = "date_of_birth")
    private LocalDate dateOfBirth;

    @Column(length = 20)
    private String gender;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "avatar_media_id", unique = true)
    private MediaAsset avatar;

    @Column(name = "username_changed_at")
    private Instant usernameChangedAt;

    public static UserProfile create(User user) {
        UserProfile profile = new UserProfile();
        profile.user = user;
        profile.userId = user.getId();
        profile.displayName = user.getUsername();
        return profile;
    }

    public void update(String displayName, String bio, LocalDate dateOfBirth, String gender) {
        this.displayName = displayName;
        this.bio = bio;
        this.dateOfBirth = dateOfBirth;
        this.gender = gender;
    }

    public void markUsernameChanged(Instant now) {
        this.usernameChangedAt = now;
    }

    public void changeAvatar(MediaAsset avatar) {
        this.avatar = avatar;
    }

    public void anonymize() {
        update("[Tài khoản đã xóa]", null, null, null);
        avatar = null;
    }
}
