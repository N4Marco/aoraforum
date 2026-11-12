package com.n4marco.aoraforumbackend.modules.notification.entity;

import com.n4marco.aoraforumbackend.modules.notification.dto.AnnouncementRequest;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "system_announcements")
@Getter
@NoArgsConstructor
public class SystemAnnouncement {

    @Id
    private UUID id;

    @Column(name = "author_id")
    private UUID authorId;

    private String title;
    private String body;
    private String kind;

    @Column(name = "publish_at")
    private Instant publishAt;

    @Column(name = "starts_at")
    private Instant startsAt;

    @Column(name = "ends_at")
    private Instant endsAt;

    private String status;

    @Column(name = "audience_cutoff")
    private Instant audienceCutoff;

    @Column(name = "last_recipient_id")
    private UUID lastRecipientId;

    @Column(name = "recipient_count")
    private int recipientCount;

    @Column(name = "published_at")
    private Instant publishedAt;

    @Column(name = "related_id")
    private UUID relatedId;

    @Column(name = "cancel_reason")
    private String cancelReason;

    @Column(name = "created_at")
    private Instant createdAt;

    @Column(name = "updated_at")
    private Instant updatedAt;

    @Version
    @Column(name = "entity_version")
    private long version;

    public static SystemAnnouncement create(UUID id, UUID actor, AnnouncementRequest request) {
        SystemAnnouncement result = new SystemAnnouncement();
        result.id = id;
        result.authorId = actor;
        result.status = "SCHEDULED";
        result.createdAt = Instant.now();
        result.update(request);
        return result;
    }

    public void update(AnnouncementRequest request) {
        title = request.title().trim();
        body = request.body().trim();
        kind = request.kind();
        publishAt = request.publishAt();
        startsAt = request.startsAt();
        endsAt = request.endsAt();
        updatedAt = Instant.now();
    }

    public boolean matches(AnnouncementRequest request) {
        return title.equals(request.title().trim()) && body.equals(request.body().trim()) && kind.equals(request.kind())
                && publishAt.equals(request.publishAt()) && Objects.equals(startsAt, request.startsAt()) && Objects.equals(endsAt, request.endsAt());
    }

    public void startPublishing() {
        if (status.equals("SCHEDULED")) {
            status = "PUBLISHING";
            audienceCutoff = Instant.now();
            publishedAt = audienceCutoff;
        }
    }

    public void advance(UUID recipient, int count, boolean complete) {
        if (recipient != null) {
            lastRecipientId = recipient;
        }
        recipientCount += count;
        status = complete ? "PUBLISHED" : "PUBLISHING";
        updatedAt = Instant.now();
    }

    public void cancel(String reason) {
        status = "CANCELED";
        cancelReason = reason.trim();
        updatedAt = Instant.now();
    }

    public static SystemAnnouncement cancellation(SystemAnnouncement original, UUID actor, String reason) {
        String title = "Đã hủy lịch bảo trì: " + original.title;
        var request = new AnnouncementRequest(title.substring(0, Math.min(title.length(), 200)),
                "Lịch bảo trì dự kiến đã được hủy. " + reason.trim(), "GENERAL", Instant.now(), null, null, 0);
        var result = create(UUID.randomUUID(), actor, request);
        result.relatedId = original.id;
        return result;
    }
}
