package com.n4marco.aoraforumbackend.modules.notification.service;

import com.n4marco.aoraforumbackend.core.exceptions.ResourceNotFoundException;
import com.n4marco.aoraforumbackend.modules.notification.dto.NotificationPageResponse;
import com.n4marco.aoraforumbackend.modules.notification.dto.NotificationResponse;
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
        List<Notification> found = notifications.page(actor, now, before, beforeId, PageRequest.of(0, 21));
        List<Notification> page = found.stream().limit(20).toList();
        String next = null;
        if (found.size() > 20) {
            Notification last = page.get(page.size() - 1);
            next = last.getSentAt() + "|" + last.getId();
        }
        return new NotificationPageResponse(page.stream().map(NotificationResponse::from).toList(), next,
                notifications.countByRecipientIdAndReadAtIsNullAndExpiresAtAfter(actor, now));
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
