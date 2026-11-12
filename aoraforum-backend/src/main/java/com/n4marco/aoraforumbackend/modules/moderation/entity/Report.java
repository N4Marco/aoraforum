package com.n4marco.aoraforumbackend.modules.moderation.entity;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "reports")
@Getter
@Setter
@NoArgsConstructor
public class Report {

    @Id
    private UUID id = UUID.randomUUID();

    @Column(name = "reporter_id")
    private UUID reporterId;

    @Column(name = "target_id")
    private UUID targetId;

    @Column(name = "moderation_case_id")
    private UUID caseId;

    private String details;

    private String status = "GROUPED";

    @Column(name = "submitted_at")
    private Instant submittedAt = Instant.now();

    @Column(name = "resolved_at")
    private Instant resolvedAt;

    @ElementCollection
    @CollectionTable(name = "report_reasons", joinColumns = @JoinColumn(name = "report_id"))
    @Column(name = "reason")
    private Set<String> reasons = new HashSet<>();
}
