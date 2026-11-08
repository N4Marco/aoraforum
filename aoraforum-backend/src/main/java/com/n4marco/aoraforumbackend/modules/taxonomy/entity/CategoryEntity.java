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

import java.util.UUID;

@Entity
@Table(name = "categories")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CategoryEntity {
    
    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    private CategoryEntity parent;

    @Column(nullable = false, length = 100)
    private String name;

    @Column(nullable = false, length = 120)
    private String slug;

    @Column(length = 1000)
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TaxonomyStatus status;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    public static CategoryEntity create(UUID id) {
        CategoryEntity entity = new CategoryEntity();
        entity.id = id;
        return entity;
    }

    public void update(String name, String slug, String description, CategoryEntity parent,
                       TaxonomyStatus status, int sortOrder) {
        this.parent = parent;
        this.name = name;
        this.slug = slug;
        this.description = description;
        this.status = status;
        this.sortOrder = sortOrder;
    }

    public void moveTo(CategoryEntity parent) {
        this.parent = parent;
    }

    public void changeOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }

    public boolean isInteractive() {
        for (CategoryEntity category = this; category != null; category = category.getParent()) {
            if (category.getStatus() == TaxonomyStatus.ARCHIVED) {
                return false;
            }
        }
        return true;
    }

}

