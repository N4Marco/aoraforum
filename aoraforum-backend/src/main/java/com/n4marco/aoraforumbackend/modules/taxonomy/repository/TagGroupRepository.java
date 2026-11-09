package com.n4marco.aoraforumbackend.modules.taxonomy.repository;

import com.n4marco.aoraforumbackend.modules.taxonomy.entity.TagGroupEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface TagGroupRepository extends JpaRepository<TagGroupEntity, UUID> {

    List<TagGroupEntity> findAllByOrderBySortOrderAsc();
}
