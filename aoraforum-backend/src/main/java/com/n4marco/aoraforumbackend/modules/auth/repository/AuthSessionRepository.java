package com.n4marco.aoraforumbackend.modules.auth.repository;

import com.n4marco.aoraforumbackend.modules.auth.entity.AuthSession;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthSessionStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AuthSessionRepository extends JpaRepository<AuthSession, UUID> {
    @Query("SELECT s FROM AuthSession s JOIN FETCH s.device WHERE s.user.id = :userId AND s.status = com.n4marco.aoraforumbackend.modules.auth.enums.AuthSessionStatus.ACTIVE AND s.idleExpiresAt > :now AND s.absoluteExpiresAt > :now ORDER BY s.lastUsedAt DESC")
    List<AuthSession> findUsableByUserId(UUID userId, Instant now);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM AuthSession s WHERE s.user.id = :userId AND s.tokenFamilyId = :familyId AND s.status = com.n4marco.aoraforumbackend.modules.auth.enums.AuthSessionStatus.ACTIVE")
    List<AuthSession> findActiveFamilyForUpdate(UUID userId, UUID familyId);

    /**
     * Khóa bản ghi theo refresh token trong suốt transaction để hai request refresh đồng thời
     * không thể cùng sử dụng thành công một token.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT authSession
            FROM AuthSession authSession
            JOIN FETCH authSession.user
            JOIN FETCH authSession.device
            WHERE authSession.refreshTokenHash = :refreshTokenHash
            """)
    Optional<AuthSession> findByRefreshTokenHashForUpdate(
            @Param("refreshTokenHash") String refreshTokenHash
    );

    @Query("""
            SELECT authSession
            FROM AuthSession authSession
            JOIN FETCH authSession.user
            WHERE authSession.id = :sessionId
            """)
    Optional<AuthSession> findWithUserById(@Param("sessionId") UUID sessionId);

    /** Chuyển toàn bộ session trong token family sang cùng trạng thái, dùng khi phát hiện reuse. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE AuthSession authSession
            SET authSession.status = :status,
                authSession.revokedAt = :revokedAt,
                authSession.revokeReason = :reason,
                authSession.lastUsedAt = :revokedAt
            WHERE authSession.tokenFamilyId = :tokenFamilyId
            """)
    void updateFamilyStatus(
            @Param("tokenFamilyId") UUID tokenFamilyId,
            @Param("status") AuthSessionStatus status,
            @Param("revokedAt") Instant revokedAt,
            @Param("reason") String reason
    );

    /** Chỉ thu hồi các session ACTIVE trong family, dùng cho logout hoặc tài khoản mất hiệu lực. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE AuthSession authSession
            SET authSession.status = :status,
                authSession.revokedAt = :revokedAt,
                authSession.revokeReason = :reason,
                authSession.lastUsedAt = :revokedAt
            WHERE authSession.tokenFamilyId = :tokenFamilyId
              AND authSession.status = :activeStatus
            """)
    void updateActiveFamilyStatus(
            @Param("tokenFamilyId") UUID tokenFamilyId,
            @Param("activeStatus") AuthSessionStatus activeStatus,
            @Param("status") AuthSessionStatus status,
            @Param("revokedAt") Instant revokedAt,
            @Param("reason") String reason
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
            UPDATE AuthSession authSession
            SET authSession.status = :status,
                authSession.revokedAt = :revokedAt,
                authSession.revokeReason = :reason,
                authSession.lastUsedAt = :revokedAt
            WHERE authSession.user.id = :userId
              AND authSession.status = :activeStatus
            """)
    void updateActiveUserSessions(
            @Param("userId") UUID userId,
            @Param("activeStatus") AuthSessionStatus activeStatus,
            @Param("status") AuthSessionStatus status,
            @Param("revokedAt") Instant revokedAt,
            @Param("reason") String reason
    );
}
