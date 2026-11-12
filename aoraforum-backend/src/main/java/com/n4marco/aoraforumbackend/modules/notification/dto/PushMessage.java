package com.n4marco.aoraforumbackend.modules.notification.dto;

import com.n4marco.aoraforumbackend.modules.notification.entity.Notification;

import java.util.UUID;

public record PushMessage(UUID id, UUID recipientId, String type, String title, String body, int attempt) {

    public static PushMessage from(Notification notification) {
        var text = NotificationText.from(notification);
        return new PushMessage(notification.getId(), notification.getRecipientId(), notification.getType(),
                text.title(), text.body(), notification.getPushAttempts());
    }
}
