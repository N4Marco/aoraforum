package com.n4marco.aoraforumbackend.modules.auth.repository;

import com.n4marco.aoraforumbackend.modules.auth.entity.AuthIdentity;
import com.n4marco.aoraforumbackend.modules.auth.enums.AuthProvider;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AuthIdentityRepository extends JpaRepository<AuthIdentity, UUID> {
    List<AuthIdentity> findByUserId(UUID userId);

    void deleteByUserId(UUID userId);

    @Query("""
            SELECT identity
            FROM AuthIdentity identity
            JOIN FETCH identity.user account
            WHERE identity.provider = :provider
              AND LOWER(account.email) = LOWER(:email)
            """)
    Optional<AuthIdentity> findByProviderAndEmailIgnoreCase(
            @Param("provider") AuthProvider provider,
            @Param("email") String email
    );

    @Query("""
            SELECT identity
            FROM AuthIdentity identity
            JOIN FETCH identity.user
            WHERE identity.provider = :provider
              AND identity.providerSubject = :providerSubject
            """)
    Optional<AuthIdentity> findByProviderAndProviderSubject(
            @Param("provider") AuthProvider provider,
            @Param("providerSubject") String providerSubject
    );

    @Query("""
            SELECT identity
            FROM AuthIdentity identity
            JOIN FETCH identity.user
            WHERE identity.user.id = :userId
              AND identity.provider = :provider
            """)
    Optional<AuthIdentity> findByUserIdAndProvider(
            @Param("userId") UUID userId,
            @Param("provider") AuthProvider provider
    );

    boolean existsByUserIdAndProvider(UUID userId, AuthProvider provider);
}
