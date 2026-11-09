package com.n4marco.aoraforumbackend.modules.taxonomy.repository;

import com.n4marco.aoraforumbackend.modules.taxonomy.entity.TagEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface TagRepository extends JpaRepository<TagEntity, UUID> {
    
    List<TagEntity> findAllByOrderByCreatedAtAscIdAsc();

    boolean existsByGroup_Id(UUID groupId);
}

