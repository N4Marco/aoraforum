package com.n4marco.aoraforumbackend.modules.auth.repository;

import com.n4marco.aoraforumbackend.modules.auth.entity.PasskeyCredential;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PasskeyCredentialRepository extends JpaRepository<PasskeyCredential, UUID> {
    long countByUserIdAndRevokedAtIsNull(UUID userId);

    void deleteByUserId(UUID userId);

    @Query("""
            SELECT credential
            FROM PasskeyCredential credential
            JOIN FETCH credential.user
            WHERE credential.user.username = :username
              AND credential.revokedAt IS NULL
            """)
    List<PasskeyCredential> findActiveByUsername(@Param("username") String username);

    @Query("""
            SELECT credential
            FROM PasskeyCredential credential
            JOIN FETCH credential.user
            WHERE credential.userHandle = :userHandle
              AND credential.revokedAt IS NULL
            """)
    List<PasskeyCredential> findActiveByUserHandle(@Param("userHandle") byte[] userHandle);

    @Query("""
            SELECT credential
            FROM PasskeyCredential credential
            JOIN FETCH credential.user
            WHERE credential.credentialId = :credentialId
              AND credential.revokedAt IS NULL
            """)
    List<PasskeyCredential> findActiveByCredentialId(@Param("credentialId") byte[] credentialId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT credential
            FROM PasskeyCredential credential
            JOIN FETCH credential.user
            WHERE credential.credentialId = :credentialId
              AND credential.revokedAt IS NULL
            """)
    Optional<PasskeyCredential> findActiveByCredentialIdForUpdate(
            @Param("credentialId") byte[] credentialId
    );

}
