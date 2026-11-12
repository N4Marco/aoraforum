package com.n4marco.aoraforumbackend.core.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "system_configs")
@Getter
@NoArgsConstructor
public class SystemConfig {

    @Id
    private String key;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Object> value;

    @Column(name = "updated_by")
    private UUID updatedBy;

    @Version
    @Column(name = "updated_at")
    private Instant updatedAt;

    public void update(Map<String, Object> value, UUID actor) {
        this.value = value;
        updatedBy = actor;
    }

}
