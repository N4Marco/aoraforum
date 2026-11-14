package com.n4marco.aoraforumbackend.modules.notification.service;

import com.n4marco.aoraforumbackend.modules.notification.model.PushMessage;
import com.n4marco.aoraforumbackend.modules.notification.entity.NotificationPreference;
import com.n4marco.aoraforumbackend.modules.notification.repository.NotificationRepository;
import com.n4marco.aoraforumbackend.modules.notification.repository.NotificationPreferenceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PushDeliveryService {

    private final NotificationRepository notifications;
    private final NotificationPreferenceRepository preferences;
    private final NotificationTextFormatter textFormatter;

    @Transactional
    public PushMessage claim(UUID id) {
        var value = notifications.findById(id).orElseThrow();
        if (!value.pushReady(Instant.now())) {
            return null;
        }
        boolean community = value.getType().equals("ADMIN_ANNOUNCEMENT") && "GENERAL".equals(value.getPayload().get("kind"));
        if (community && !preferences.findById(value.getRecipientId()).map(NotificationPreference::isCommunityPush).orElse(true)) {
            value.completePush(false);
            return null;
        }
        value.claimPush();
        notifications.flush();
        return PushMessage.from(value, textFormatter.format(value));
    }

    @Transactional
    public void complete(PushMessage message, boolean delivered, boolean retry) {
        notifications.findById(message.id()).filter(value -> value.getPushStatus().equals("SENDING")
                && value.getPushAttempts() == message.attempt()).ifPresent(value -> {
                    if (retry) {
                        value.retryPush();
                    } else {
                        value.completePush(delivered);
                    }
                });
    }

    @Transactional
    public void cleanExpired() {
        notifications.deleteAll(notifications.findByExpiresAtLessThanEqual(Instant.now(), PageRequest.of(0, 100)));
    }
}
