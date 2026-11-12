package com.n4marco.aoraforumbackend.modules.content.repository;

import com.n4marco.aoraforumbackend.modules.content.entity.ContentReview;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface ContentReviewRepository extends JpaRepository<ContentReview, UUID> {

    List<ContentReview> findByRevisionIdOrderByDecidedAtDesc(UUID revisionId);

    List<ContentReview> findByRevisionIdAndStatusIn(UUID revisionId, Collection<String> statuses);

}
