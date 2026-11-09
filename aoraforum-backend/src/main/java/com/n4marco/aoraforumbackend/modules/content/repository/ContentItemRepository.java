package com.n4marco.aoraforumbackend.modules.content.repository;

import com.n4marco.aoraforumbackend.modules.content.entity.ContentItem;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ContentItemRepository extends JpaRepository<ContentItem, UUID> {

}
