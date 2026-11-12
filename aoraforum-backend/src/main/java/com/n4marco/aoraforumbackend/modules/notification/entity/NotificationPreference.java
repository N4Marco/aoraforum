package com.n4marco.aoraforumbackend.modules.notification.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Entity
@Table(name = "notification_preferences")
@Getter
@NoArgsConstructor
public class NotificationPreference {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "community_push", nullable = false)
    private boolean communityPush = true;

    public static NotificationPreference create(UUID user) {
        NotificationPreference result = new NotificationPreference();
        result.userId = user;
        return result;
    }

    public void update(boolean communityPush) {
        this.communityPush = communityPush;
    }
}
