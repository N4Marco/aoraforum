package com.n4marco.aoraforumbackend.modules.profile.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Entity
@Table(name = "user_reputations")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserReputation {

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "level_code", nullable = false, length = 10)
    private String levelCode;

    @Column(name = "total_points", nullable = false)
    private long totalPoints;

    @Version
    @Column(name = "entity_version", nullable = false)
    private long version;

    public static UserReputation create(UUID userId) {
        UserReputation reputation = new UserReputation();
        reputation.userId = userId;
        reputation.levelCode = "LV1";
        reputation.totalPoints = 0;
        return reputation;
    }

    public void updatePoints(long points, String level) {
        totalPoints = points;
        levelCode = level;
    }
}
