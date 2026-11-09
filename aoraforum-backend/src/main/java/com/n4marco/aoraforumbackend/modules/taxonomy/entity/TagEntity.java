package com.n4marco.aoraforumbackend.modules.taxonomy.entity;

import com.n4marco.aoraforumbackend.modules.taxonomy.enums.TaxonomyStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "tags")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TagEntity {
    
    @Id
    private UUID id;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 120)
    private String slug;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "group_id", nullable = false)
    private TagGroupEntity group;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TaxonomyStatus status;

    public static TagEntity create(UUID id) {
        TagEntity entity = new TagEntity();
        entity.id = id;
        entity.createdAt = Instant.now();
        return entity;
    }

    public void update(String name, String slug, TaxonomyStatus status, TagGroupEntity group) {
        this.name = name;
        this.slug = slug;
        this.status = status;
        this.group = group;
    }

    public boolean isInteractive() {
        return status == TaxonomyStatus.ACTIVE && group.getStatus() == TaxonomyStatus.ACTIVE;
    }

}

