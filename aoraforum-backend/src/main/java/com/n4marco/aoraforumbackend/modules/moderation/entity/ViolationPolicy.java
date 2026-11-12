package com.n4marco.aoraforumbackend.modules.moderation.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "violation_policies")
@Getter
@Setter
@NoArgsConstructor
public class ViolationPolicy {

    @Id
    private String reason;

    private String severity;

    @Column(name = "default_action")
    private String defaultAction;

    private boolean active = true;
}
