package com.n4marco.aoraforumbackend.core.repository;

import com.n4marco.aoraforumbackend.core.entity.OutboxEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface OutboxEventRepository extends JpaRepository<OutboxEvent, UUID> {

}
