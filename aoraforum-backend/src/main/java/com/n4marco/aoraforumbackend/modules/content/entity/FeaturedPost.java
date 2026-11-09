package com.n4marco.aoraforumbackend.modules.content.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "featured_posts")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class FeaturedPost {

    @Id
    private UUID id;

    @Column(name = "post_id")
    private UUID postId;

    @Column(name = "featured_by")
    private UUID featuredBy;

    @Column(name = "route_key")
    private String routeKey;

    private int position;

    @Column(name = "featured_at")
    private Instant featuredAt;

    @Column(name = "revoked_at")
    private Instant revokedAt;

    public static FeaturedPost create(UUID post, UUID actor, String route, int position) {
        FeaturedPost featured = new FeaturedPost();
        featured.id = UUID.randomUUID();
        featured.postId = post;
        featured.featuredBy = actor;
        featured.routeKey = route;
        featured.position = position;
        featured.featuredAt = Instant.now();
        return featured;
    }

    public void revoke() {
        revokedAt = Instant.now();
    }
}
