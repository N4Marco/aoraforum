package com.n4marco.aoraforumbackend.modules.reputation.repository;

import com.n4marco.aoraforumbackend.modules.reputation.entity.ReputationEntry;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ReputationEntryRepository extends JpaRepository<ReputationEntry, UUID> {

    boolean existsByIdempotencyKey(String key);
}
