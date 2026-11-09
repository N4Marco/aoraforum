package com.n4marco.aoraforumbackend.modules.content.repository;

import com.n4marco.aoraforumbackend.modules.content.entity.PostOperation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface PostOperationRepository extends JpaRepository<PostOperation, UUID> {

}
