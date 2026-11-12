package com.n4marco.aoraforumbackend.modules.notification.service;

import com.n4marco.aoraforumbackend.core.entity.OutboxEvent;
import com.n4marco.aoraforumbackend.core.repository.OutboxEventRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRevisionRepository;
import com.n4marco.aoraforumbackend.modules.notification.entity.Notification;
import com.n4marco.aoraforumbackend.modules.notification.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PostNotificationWorker {

    private final OutboxEventRepository events;
    private final NotificationRepository notifications;
    private final PostRevisionRepository revisions;

    @Transactional
    public void process(UUID id) {
        OutboxEvent event = events.findById(id).orElseThrow();
        if (!event.ready()) {
            return;
        }
        Object author = event.getPayload().get("authorId");
        if (author != null && !notifications.existsByDedupeKey("post-review:" + id)) {
            Map<String, Object> payload = new LinkedHashMap<>(event.getPayload());
            payload.put("approved", event.getEventType().equals("POST_PUBLISHED"));
            if (!payload.containsKey("title") && payload.get("revisionId") != null) {
                revisions.findById(UUID.fromString(payload.get("revisionId").toString()))
                        .ifPresent(revision -> payload.put("title", revision.getTitle()));
            }
            notifications.save(Notification.review(UUID.fromString(author.toString()), id, payload));
        }
        event.processed();
    }

    @Transactional
    public void failed(UUID id) {
        events.findById(id).filter(OutboxEvent::ready).ifPresent(OutboxEvent::retry);
    }
}
