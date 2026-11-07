package com.n4marco.aoraforumbackend.modules.notification.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Entity
@Table(name = "notification_preferences")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class NotificationPreference {
    @Id
    @Column(name = "user_id")
    private UUID userId;
    @Column(name = "interaction_push", nullable = false)
    private boolean interactionPush;
    @Column(name = "milestone_push", nullable = false)
    private boolean milestonePush;
    @Column(name = "community_push", nullable = false)
    private boolean communityPush;

    public static NotificationPreference create(UUID userId) {
        NotificationPreference preference = new NotificationPreference();
        preference.userId = userId;
        preference.interactionPush = true;
        preference.milestonePush = true;
        preference.communityPush = true;
        return preference;
    }
}
