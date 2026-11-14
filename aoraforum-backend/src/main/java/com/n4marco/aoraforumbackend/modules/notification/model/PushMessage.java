package com.n4marco.aoraforumbackend.modules.notification.model;

import com.n4marco.aoraforumbackend.modules.notification.entity.Notification;

import java.util.UUID;

public record PushMessage(UUID id, UUID recipientId, String type, String title, String body, int attempt) {

    public static PushMessage from(Notification notification, NotificationText text) {
        return new PushMessage(notification.getId(), notification.getRecipientId(), notification.getType(),
                text.title(), text.body(), notification.getPushAttempts());
    }
}
