package com.n4marco.aoraforumbackend.modules.content.service;

import com.n4marco.aoraforumbackend.core.entity.AuditLog;
import com.n4marco.aoraforumbackend.core.entity.OutboxEvent;
import com.n4marco.aoraforumbackend.core.repository.AuditLogRepository;
import com.n4marco.aoraforumbackend.core.repository.OutboxEventRepository;
import com.n4marco.aoraforumbackend.modules.content.entity.Post;
import com.n4marco.aoraforumbackend.modules.content.entity.PostRevision;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRetentionHoldRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRevisionRepository;
import com.n4marco.aoraforumbackend.modules.moderation.entity.ModerationAction;
import com.n4marco.aoraforumbackend.modules.moderation.repository.ModerationActionRepository;
import com.n4marco.aoraforumbackend.modules.notification.entity.Notification;
import com.n4marco.aoraforumbackend.modules.notification.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PostPurgeWorker {

    private final PostRepository posts;
    private final PostRevisionRepository revisions;
    private final PostRetentionHoldRepository holds;
    private final PostMediaService media;
    private final AuditLogRepository audits;
    private final NotificationRepository notifications;
    private final OutboxEventRepository events;
    private final ModerationActionRepository moderationActions;

    @Transactional
    public void purge(UUID id) {
        Post post = posts.findById(id).orElseThrow();
        Instant now = Instant.now();
        if (!post.getStatus().equals("DELETED") || post.getPurgedAt() != null
                || post.getContent().getDeletedAt() == null
                || post.getContent().getDeletedAt().isAfter(now.minus(Duration.ofDays(30)))
                || holds.held(id, now)) {
            return;
        }
        for (PostRevision revision : revisions.findByPostIdOrderByNumberDesc(id)) {
            media.replace(revision.getId(), List.of());
            revision.purge();
        }
        post.purge();
        moderationActions.forPost(id).forEach(ModerationAction::clearContent);
        notifications.forPost(id.toString()).forEach(Notification::clearPostContent);
        events.findByAggregateTypeAndAggregateId("POST", id).forEach(OutboxEvent::clearPostContent);
        audits.save(AuditLog.create(null, "post:purge", "POST", id, null,
                Map.of("purgedAt", now.toString())));
    }
}
