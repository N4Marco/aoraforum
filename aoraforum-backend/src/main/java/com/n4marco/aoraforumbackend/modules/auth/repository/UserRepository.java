package com.n4marco.aoraforumbackend.modules.auth.repository;

import com.n4marco.aoraforumbackend.modules.auth.entity.User;
import com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

    @Query("""
            SELECT u FROM User u
            WHERE (:search = '' OR lower(u.email) LIKE :search ESCAPE '!' OR lower(u.username) LIKE :search ESCAPE '!')
              AND u.status IN (com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus.ACTIVE,
                               com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus.BANNED)
              AND u.status = coalesce(:status, u.status)
              AND NOT EXISTS (SELECT r.id FROM RoleAssignment r WHERE r.user.id = u.id
                  AND r.role.code = 'ADMIN' AND r.revokedAt IS NULL
                  AND r.validFrom <= :now AND (r.validUntil IS NULL OR r.validUntil > :now))
              AND (:role = '' OR (:role = 'USER' AND NOT EXISTS (
                  SELECT r.id FROM RoleAssignment r WHERE r.user.id = u.id
                  AND r.role.code = 'MODERATOR' AND r.revokedAt IS NULL
                  AND r.validFrom <= :now AND (r.validUntil IS NULL OR r.validUntil > :now)))
                OR (:role = 'MODERATOR' AND EXISTS (
                  SELECT r.id FROM RoleAssignment r WHERE r.user.id = u.id
                  AND r.role.code = 'MODERATOR' AND r.revokedAt IS NULL
                  AND r.validFrom <= :now AND (r.validUntil IS NULL OR r.validUntil > :now))))
            ORDER BY u.registeredAt DESC, u.id DESC
            """)
    Slice<User> searchAccounts(String search, String role, UserStatus status, Instant now, Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT u FROM User u WHERE u.id = :id")
    Optional<User> findForUpdate(UUID id);

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    boolean existsByUsernameIgnoreCase(String username);
}
