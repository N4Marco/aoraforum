package com.n4marco.aoraforumbackend.modules.notification.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "notifications")
@Getter
@NoArgsConstructor
public class Notification {

    @Id
    private UUID id;

    @Column(name = "recipient_id", nullable = false)
    private UUID recipientId;

    @Column(name = "notification_type", nullable = false)
    private String type;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb", nullable = false)
    private Map<String, Object> payload;

    @Column(name = "dedupe_key", nullable = false)
    private String dedupeKey;

    @Column(name = "read_at")
    private Instant readAt;

    @Column(name = "sent_at", nullable = false)
    private Instant sentAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Version
    @Column(name = "entity_version", nullable = false)
    private long version;

    public static Notification review(UUID recipient, UUID event, Map<String, Object> payload) {
        Notification result = new Notification();
        result.id = UUID.randomUUID();
        result.recipientId = recipient;
        result.type = "POST_REVIEW_RESULT";
        result.payload = payload;
        result.dedupeKey = "post-review:" + event;
        result.sentAt = Instant.now();
        result.expiresAt = result.sentAt.plus(Duration.ofDays(90));
        return result;
    }

    public void read() {
        if (readAt == null) {
            readAt = Instant.now();
        }
    }

    public static Notification moderation(UUID user, UUID event, String type, Map<String, Object> payload) {
        Notification result = review(user, event, payload);
        result.type = type;
        result.dedupeKey = type + ":" + event + ":" + user;
        return result;
    }

    public void clearPostContent() {
        Map<String, Object> cleaned = new LinkedHashMap<>(payload);
        cleaned.put("title", "[Bài viết đã xóa]");
        cleaned.remove("reason");
        payload = cleaned;
    }
}
