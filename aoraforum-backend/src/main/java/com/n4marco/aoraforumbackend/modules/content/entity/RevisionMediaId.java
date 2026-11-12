package com.n4marco.aoraforumbackend.modules.content.entity;

import lombok.AllArgsConstructor;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.util.UUID;

@EqualsAndHashCode
@NoArgsConstructor
@AllArgsConstructor
public class RevisionMediaId implements Serializable {

    private UUID revisionId;

    private UUID mediaId;
}
