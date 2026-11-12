package com.n4marco.aoraforumbackend.modules.notification.service;

import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import com.n4marco.aoraforumbackend.modules.notification.entity.Notification;
import com.n4marco.aoraforumbackend.modules.notification.repository.NotificationRepository;
import com.n4marco.aoraforumbackend.modules.notification.repository.SystemAnnouncementRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AnnouncementPublisher {

    private final SystemAnnouncementRepository announcements;
    private final UserRepository users;
    private final NotificationRepository notifications;

    @Transactional
    public void publish(UUID id) {
        var value = announcements.findById(id).orElseThrow();
        if (!value.getStatus().equals("SCHEDULED") && !value.getStatus().equals("PUBLISHING") || value.getPublishAt().isAfter(Instant.now())) {
            return;
        }
        value.startPublishing();
        var recipients = users.announcementRecipients(value.getAudienceCutoff(), value.getLastRecipientId(), PageRequest.of(0, 100));
        for (var user : recipients) {
            String dedupeKey = "ADMIN_ANNOUNCEMENT:" + value.getId() + ":" + user.getId();
            if (!notifications.existsByDedupeKey(dedupeKey)) {
                notifications.save(Notification.moderation(user.getId(), value.getId(), "ADMIN_ANNOUNCEMENT", Map.of(
                        "title", value.getTitle(), "body", value.getBody(), "kind", value.getRelatedId() == null ? value.getKind() : "MAINTENANCE",
                        "announcementId", (value.getRelatedId() == null ? value.getId() : value.getRelatedId()).toString())));
            }
        }
        UUID last = recipients.isEmpty() ? null : recipients.get(recipients.size() - 1).getId();
        value.advance(last, recipients.size(), recipients.size() < 100);
        announcements.flush();
    }
}
