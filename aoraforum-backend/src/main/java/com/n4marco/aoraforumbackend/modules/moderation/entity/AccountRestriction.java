package com.n4marco.aoraforumbackend.modules.moderation.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "account_restrictions")
@Getter
@Setter
@NoArgsConstructor
public class AccountRestriction {

    @Id
    private UUID id;

    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "restriction_type")
    private String type;

    @Column(name = "scope_category_id")
    private UUID categoryId;

    private String status;

    @Column(name = "starts_at")
    private Instant startsAt;

    @Column(name = "ends_at")
    private Instant endsAt;

    @Column(name = "source_action_id")
    private UUID sourceActionId;

    @Column(name = "scope_type")
    private String scopeType;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    @Version
    @Column(name = "entity_version")
    private long version;

}
