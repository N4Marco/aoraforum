package com.n4marco.aoraforumbackend.modules.moderation.repository;

import com.n4marco.aoraforumbackend.modules.moderation.entity.AccountRestriction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface AccountRestrictionRepository extends JpaRepository<AccountRestriction, UUID> {

    List<AccountRestriction> findBySourceActionId(UUID actionId);

    @Query("""
            SELECT count(r) > 0 FROM AccountRestriction r
              WHERE r.userId = :user
              AND r.type = 'ACCOUNT_BAN'
              AND r.status = 'ACTIVE'
              AND r.startsAt <= :now
              AND (r.endsAt IS NULL OR r.endsAt > :now)
            """)
    boolean banned(UUID user, Instant now);

    @Query("""
            SELECT count(r) > 0 FROM AccountRestriction r
            WHERE r.userId = :user AND r.status = 'ACTIVE'
              AND r.type IN ('POSTING_MUTE', 'INTERACTION_MUTE', 'ACCOUNT_BAN')
              AND r.startsAt <= :now AND (r.endsAt IS NULL OR r.endsAt > :now)
              AND (r.categoryId IS NULL OR r.categoryId IN :categories)
            """)
    boolean preventsPosting(UUID user, Collection<UUID> categories, Instant now);
}
