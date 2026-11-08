package com.n4marco.aoraforumbackend.core.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "audit_logs")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AuditLog {
    
    @Id
    private UUID id;

    @Column(name = "actor_id")
    private UUID actorId;

    @Column(nullable = false, length = 120)
    private String action;

    @Column(name = "target_type", nullable = false, length = 80)
    private String targetType;

    @Column(name = "target_id")
    private UUID targetId;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "before_value", columnDefinition = "jsonb")
    private Map<String, Object> before;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "after_value", nullable = false, columnDefinition = "jsonb")
    private Map<String, Object> after;

    @Column(name = "occurred_at", nullable = false)
    private Instant occurredAt;

    public static AuditLog create(UUID actor, String action, String type, UUID target,
                                  Map<String, Object> before, Map<String, Object> after) {
        AuditLog log = new AuditLog();
        log.id = UUID.randomUUID();
        log.actorId = actor;
        log.action = action;
        log.targetType = type;
        log.targetId = target;
        log.before = before;
        log.after = after;
        log.occurredAt = Instant.now();
        return log;
    }
}
