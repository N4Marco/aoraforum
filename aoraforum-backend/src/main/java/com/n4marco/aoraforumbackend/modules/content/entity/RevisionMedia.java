package com.n4marco.aoraforumbackend.modules.content.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Entity
@Table(name = "revision_media")
@IdClass(RevisionMediaId.class)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class RevisionMedia {

    @Id
    @Column(name = "revision_id")
    private UUID revisionId;

    @Id
    @Column(name = "media_id")
    private UUID mediaId;

    @Column(name = "sort_order", nullable = false)
    private int sortOrder;

    public RevisionMedia(UUID revisionId, UUID mediaId, int sortOrder) {
        this.revisionId = revisionId;
        this.mediaId = mediaId;
        this.sortOrder = sortOrder;
    }
}
