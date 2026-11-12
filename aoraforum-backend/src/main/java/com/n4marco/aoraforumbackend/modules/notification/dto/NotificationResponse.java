package com.n4marco.aoraforumbackend.modules.notification.dto;

import com.n4marco.aoraforumbackend.modules.notification.entity.Notification;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

public record NotificationResponse(
        UUID id,
        String type,
        Map<String, Object> payload,
        Instant sentAt,
        Instant readAt,
        String title,
        String body
) {
    public static NotificationResponse from(Notification value) {
        var text = NotificationText.from(value);
        return new NotificationResponse(value.getId(), value.getType(), value.getPayload(),
                value.getSentAt(), value.getReadAt(), text.title(), text.body());
    }
}
