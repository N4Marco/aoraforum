package com.n4marco.aoraforumbackend.modules.reputation.repository;

import com.n4marco.aoraforumbackend.modules.reputation.entity.LevelPolicy;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LevelPolicyRepository extends JpaRepository<LevelPolicy, String> {

}
