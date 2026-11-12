package com.n4marco.aoraforumbackend.modules.moderation.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "moderation_actions")
@Getter
@Setter
@NoArgsConstructor
public class ModerationAction {

    @Id
    private UUID id = UUID.randomUUID();

    @Column(name = "moderation_case_id")
    private UUID caseId;

    @Column(name = "actor_id")
    private UUID actorId;

    @Column(name = "affected_user_id")
    private UUID affectedUserId;

    @Column(name = "action_type")
    private String type;

    private String reason;

    @Column(name = "decided_at")
    private Instant decidedAt = Instant.now();

    @Column(name = "reversed_at")
    private Instant reversedAt;

    @Version
    @Column(name = "entity_version")
    private long version;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "before_state", columnDefinition = "jsonb")
    private Map<String, Object> beforeState;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "after_state", columnDefinition = "jsonb")
    private Map<String, Object> afterState;

    public void clearContent() {
        beforeState = redact(beforeState);
        afterState = redact(afterState);
    }

    private Map<String, Object> redact(Map<String, Object> source) {
        Map<String, Object> result = new LinkedHashMap<>(source);
        result.remove("body");
        result.remove("media");
        if (result.containsKey("title")) {
            result.put("title", "[Nội dung đã xóa]");
        }
        return result;
    }
}
