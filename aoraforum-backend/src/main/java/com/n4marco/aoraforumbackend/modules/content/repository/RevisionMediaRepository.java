package com.n4marco.aoraforumbackend.modules.content.repository;

import com.n4marco.aoraforumbackend.modules.content.entity.RevisionMedia;
import com.n4marco.aoraforumbackend.modules.content.entity.RevisionMediaId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface RevisionMediaRepository extends JpaRepository<RevisionMedia, RevisionMediaId> {

    List<RevisionMedia> findByRevisionIdOrderBySortOrderAsc(UUID revisionId);
}
