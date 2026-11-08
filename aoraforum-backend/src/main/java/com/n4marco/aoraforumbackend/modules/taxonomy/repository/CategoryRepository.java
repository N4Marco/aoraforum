package com.n4marco.aoraforumbackend.modules.taxonomy.repository;

import com.n4marco.aoraforumbackend.modules.taxonomy.entity.CategoryEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface CategoryRepository extends JpaRepository<CategoryEntity, UUID> {

    List<CategoryEntity> findAllByOrderBySortOrderAsc();

    List<CategoryEntity> findByParentOrderBySortOrderAsc(CategoryEntity parent);

    boolean existsByParent_Id(UUID parentId);
}

