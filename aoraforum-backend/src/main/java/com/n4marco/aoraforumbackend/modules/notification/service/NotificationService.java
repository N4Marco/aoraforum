package com.n4marco.aoraforumbackend.modules.notification.service;

import com.n4marco.aoraforumbackend.core.exception.ResourceNotFoundException;
import com.n4marco.aoraforumbackend.modules.notification.dto.NotificationPageResponse;
import com.n4marco.aoraforumbackend.modules.notification.dto.NotificationResponse;
import com.n4marco.aoraforumbackend.modules.notification.dto.NotificationPreferenceResponse;
import com.n4marco.aoraforumbackend.modules.notification.dto.UnreadNotificationResponse;
import com.n4marco.aoraforumbackend.modules.notification.entity.NotificationPreference;
import com.n4marco.aoraforumbackend.modules.notification.repository.NotificationPreferenceRepository;
import com.n4marco.aoraforumbackend.modules.notification.entity.Notification;
import com.n4marco.aoraforumbackend.modules.notification.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class NotificationService {

    private final NotificationRepository notifications;
    private final NotificationPreferenceRepository preferences;
    private final NotificationTextFormatter textFormatter;

    public NotificationResponse detail(UUID actor, UUID id) {
        return notifications.findByIdAndRecipientId(id, actor).filter(value -> value.getExpiresAt().isAfter(Instant.now()))
                .map(this::response).orElseThrow(() -> new ResourceNotFoundException("notification", id.toString()));
    }

    public UnreadNotificationResponse unread(UUID actor) {
        return new UnreadNotificationResponse(notifications.countByRecipientIdAndReadAtIsNullAndExpiresAtAfter(actor, Instant.now()));
    }

    public NotificationPreferenceResponse preferences(UUID actor) {
        return new NotificationPreferenceResponse(preferences.findById(actor).map(NotificationPreference::isCommunityPush).orElse(true));
    }

    @Transactional
    public NotificationPreferenceResponse updatePreferences(UUID actor, boolean communityPush) {
        var preference = preferences.findById(actor).orElseGet(() -> NotificationPreference.create(actor));
        preference.update(communityPush);
        preferences.save(preference);
        return new NotificationPreferenceResponse(communityPush);
    }

    public NotificationPageResponse list(UUID actor, String cursor) {
        Instant before = Instant.parse("9999-12-31T23:59:59Z");
        UUID beforeId = UUID.fromString("ffffffff-ffff-ffff-ffff-ffffffffffff");
        if (cursor != null) {
            try {
                String[] values = cursor.split("[|]");
                before = Instant.parse(values[0]);
                beforeId = UUID.fromString(values[1]);
            } catch (RuntimeException failure) {
                throw new IllegalArgumentException("Cursor thông báo không hợp lệ.");
            }
        }
        Instant now = Instant.now();
        List<Notification> found = notifications.page(actor, now, before, beforeId, PageRequest.of(0, 11));
        List<Notification> page = found.stream().limit(10).toList();
        String next = null;
        if (found.size() > 10) {
            Notification last = page.get(page.size() - 1);
            next = last.getSentAt() + "|" + last.getId();
        }
        return new NotificationPageResponse(page.stream().map(this::response).toList(), next,
                notifications.countByRecipientIdAndReadAtIsNullAndExpiresAtAfter(actor, now));
    }

    private NotificationResponse response(Notification value) {
        var text = textFormatter.format(value);
        return NotificationResponse.from(value, text.title(), text.body());
    }

    @Transactional
    public void read(UUID actor, UUID id) {
        notifications.findByIdAndRecipientId(id, actor)
                .orElseThrow(() -> new ResourceNotFoundException("notification", id.toString())).read();
    }

    @Transactional
    public void readAll(UUID actor) {
        notifications.findByRecipientIdAndReadAtIsNullAndExpiresAtAfter(actor, Instant.now()).forEach(Notification::read);
    }
}
