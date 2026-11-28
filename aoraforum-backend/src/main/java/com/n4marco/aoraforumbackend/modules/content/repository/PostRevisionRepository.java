package com.n4marco.aoraforumbackend.modules.content.repository;

import com.n4marco.aoraforumbackend.modules.content.entity.PostRevision;
import com.n4marco.aoraforumbackend.modules.content.entity.PostStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface PostRevisionRepository extends JpaRepository<PostRevision, UUID> {

    List<PostRevision> findByPostIdAndStatusAndIdNotOrderByReviewedAtDescIdDesc(
            UUID postId, PostStatus status, UUID currentId);

    boolean existsByPostIdAndStatusAndIdNot(UUID postId, PostStatus status, UUID currentId);

    boolean existsByCategoryId(UUID categoryId);

    @Query(value = "SELECT EXISTS (SELECT 1 FROM post_revisions WHERE jsonb_exists(tag_ids, :tagId))", nativeQuery = true)
    boolean usesTag(String tagId);
}
