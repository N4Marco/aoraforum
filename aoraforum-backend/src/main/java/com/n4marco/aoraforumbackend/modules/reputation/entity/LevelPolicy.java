package com.n4marco.aoraforumbackend.modules.reputation.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "level_policies")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class LevelPolicy {


    @Id
    private String level;

    @Column(name = "minimum_points", nullable = false)
    private long minimumPoints;

    @Column(name = "post_limit_24_hours")
    private Integer postLimit;

    @Column(name = "queue_priority", nullable = false)
    private int queuePriority;

    @Column(name = "direct_publish", nullable = false)
    private boolean directPublish;

}
