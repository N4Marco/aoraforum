package com.n4marco.aoraforumbackend.modules.content.repository;

import com.n4marco.aoraforumbackend.modules.content.entity.PostCategoryAssignment;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.util.UUID;

public interface PostCategoryAssignmentRepository extends Repository<PostCategoryAssignment, UUID> {

    boolean existsByCategoryId(UUID categoryId);
    
    @Modifying
    @Query("update PostCategoryAssignment p set p.categoryId = :target where p.categoryId = :source")
    int transfer(@Param("source") UUID source, @Param("target") UUID target);
}
