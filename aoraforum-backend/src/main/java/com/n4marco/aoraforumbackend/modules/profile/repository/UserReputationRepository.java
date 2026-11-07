package com.n4marco.aoraforumbackend.modules.profile.repository;

import com.n4marco.aoraforumbackend.modules.profile.entity.UserReputation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface UserReputationRepository extends JpaRepository<UserReputation, UUID> {}
