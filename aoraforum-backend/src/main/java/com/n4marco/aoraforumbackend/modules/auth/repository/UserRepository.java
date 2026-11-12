package com.n4marco.aoraforumbackend.modules.auth.repository;

import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus;
import jakarta.persistence.LockModeType;
import jakarta.persistence.QueryHint;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.QueryHints;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

    @Query("""
            SELECT u FROM User u WHERE u.status = com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus.ACTIVE
                AND u.registeredAt <= :cutoff AND (:after IS NULL OR u.id > :after)
            ORDER BY u.id
            """)
    List<User> announcementRecipients(Instant cutoff, UUID after, Pageable pageable);

    @Query("""
            SELECT u FROM User u LEFT JOIN UserProfile p ON p.userId = u.id
            WHERE (:search = '' OR lower(u.email) LIKE :search ESCAPE '!'
                OR lower(u.username) LIKE :search ESCAPE '!' OR lower(p.displayName) LIKE :search ESCAPE '!')
              AND u.status IN (com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus.ACTIVE,
                  com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus.BANNED)
              AND NOT EXISTS (SELECT administrator.id FROM RoleAssignment administrator
                  WHERE administrator.user.id = u.id AND administrator.role.code = 'ADMIN'
                    AND administrator.revokedAt IS NULL AND administrator.validFrom <= :now
                    AND (administrator.validUntil IS NULL OR administrator.validUntil > :now))
              AND (:status IS NULL
                OR (u.status = :status
                  AND (u.status <> com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus.ACTIVE
                    OR NOT EXISTS (SELECT restriction.id FROM AccountRestriction restriction
                        WHERE restriction.userId = u.id AND restriction.type = 'ACCOUNT_BAN'
                          AND restriction.status = 'ACTIVE' AND restriction.startsAt <= :now
                          AND (restriction.endsAt IS NULL OR restriction.endsAt > :now))))
                OR (:status = com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus.BANNED
                  AND u.status = com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus.ACTIVE
                  AND EXISTS (SELECT restriction.id FROM AccountRestriction restriction
                      WHERE restriction.userId = u.id AND restriction.type = 'ACCOUNT_BAN'
                        AND restriction.status = 'ACTIVE' AND restriction.startsAt <= :now
                        AND (restriction.endsAt IS NULL OR restriction.endsAt > :now))))
              AND (:role = '' OR (:role = 'USER' AND NOT EXISTS (
                  SELECT r.id FROM RoleAssignment r WHERE r.user.id = u.id
                    AND r.role.code IN ('ADMIN', 'MODERATOR') AND r.revokedAt IS NULL
                    AND r.validFrom <= :now AND (r.validUntil IS NULL OR r.validUntil > :now)))
                OR (:role <> 'USER' AND EXISTS (SELECT r.id FROM RoleAssignment r WHERE r.user.id = u.id
                    AND r.role.code = :role AND r.revokedAt IS NULL
                    AND r.validFrom <= :now AND (r.validUntil IS NULL OR r.validUntil > :now))))
            ORDER BY u.registeredAt DESC, u.id DESC
            """)
    Slice<User> searchAccounts(String search, String role, UserStatus status, Instant now, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM User u WHERE u.id = :id")
    Optional<User> findForUpdate(UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @QueryHints(@QueryHint(name = "jakarta.persistence.lock.timeout", value = "-2"))
    @Query("SELECT u FROM User u WHERE u.status = com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus.PENDING_DELETION AND u.pendingDeletionAt <= :before ORDER BY u.pendingDeletionAt")
    List<User> findExpiredDeletions(Instant before, Pageable pageable);

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByUsernameIgnoreCase(String username);
}
