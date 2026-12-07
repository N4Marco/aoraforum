package com.n4marco.aoraforumbackend.modules.profile.repository;

import com.n4marco.aoraforumbackend.modules.profile.entity.UserProfile;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProfileRepository extends JpaRepository<UserProfile, UUID> {
    @EntityGraph(attributePaths = {"user", "avatar"})
    Optional<UserProfile> findByUserId(UUID userId);

    @EntityGraph(attributePaths = {"user", "avatar"})
    List<UserProfile> findAllByUserIdIn(Collection<UUID> userIds);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM UserProfile p WHERE p.userId = :id")
    Optional<UserProfile> findForUpdate(UUID id);
}
