package com.n4marco.aoraforumbackend.modules.auth.repository;

import com.n4marco.aoraforumbackend.modules.auth.entity.AuthChallenge;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthChallengePurpose;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface AuthChallengeRepository extends JpaRepository<AuthChallenge, UUID> {
    @Modifying(flushAutomatically = true)
    @Query("DELETE FROM AuthChallenge c WHERE c.user.id = :userId OR c.provisionalUserId = :userId OR c.destination = :email")
    void deleteIdentifyingChallenges(UUID userId, String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT challenge
            FROM AuthChallenge challenge
            LEFT JOIN FETCH challenge.user
            WHERE challenge.transactionTokenHash = :tokenHash
              AND challenge.purpose = :purpose
            """)
    Optional<AuthChallenge> findForUpdate(
            @Param("tokenHash") String tokenHash,
            @Param("purpose") AuthChallengePurpose purpose
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE AuthChallenge challenge
            SET challenge.consumedAt = :now
            WHERE challenge.purpose = :purpose
              AND challenge.destinationHash = :destinationHash
              AND challenge.consumedAt IS NULL
              AND challenge.expiresAt > :now
            """)
    void consumeOpenChallenges(
            @Param("purpose") AuthChallengePurpose purpose,
            @Param("destinationHash") String destinationHash,
            @Param("now") Instant now
    );
}
