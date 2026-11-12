package com.n4marco.aoraforumbackend.modules.moderation.repository;

import com.n4marco.aoraforumbackend.modules.moderation.entity.ViolationPolicy;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ViolationPolicyRepository extends JpaRepository<ViolationPolicy, String> {

    List<ViolationPolicy> findByActiveTrue();
}
