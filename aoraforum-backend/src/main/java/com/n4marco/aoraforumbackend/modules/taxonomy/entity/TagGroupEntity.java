package com.n4marco.aoraforumbackend.modules.taxonomy.entity;

import com.n4marco.aoraforumbackend.modules.taxonomy.enums.TaxonomyStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Entity
@Table(name = "tag_groups")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TagGroupEntity {

    @Id
    private UUID id;

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TaxonomyStatus status;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    public static TagGroupEntity create(UUID id) {
        TagGroupEntity entity = new TagGroupEntity();
        entity.id = id;
        return entity;
    }

    public void update(String name, TaxonomyStatus status, int sortOrder) {
        this.name = name;
        this.status = status;
        this.sortOrder = sortOrder;
    }

    public void changeOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }
}
