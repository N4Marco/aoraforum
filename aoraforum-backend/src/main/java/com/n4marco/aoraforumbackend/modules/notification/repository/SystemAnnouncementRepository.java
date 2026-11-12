package com.n4marco.aoraforumbackend.modules.notification.repository;

import com.n4marco.aoraforumbackend.modules.notification.entity.SystemAnnouncement;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface SystemAnnouncementRepository extends JpaRepository<SystemAnnouncement, UUID> {

    @Query("""
            SELECT a FROM SystemAnnouncement a WHERE (:status = '' OR a.status = :status)
            ORDER BY a.createdAt DESC, a.id DESC
            """)
    Slice<SystemAnnouncement> list(String status, Pageable pageable);

    @Query("""
            SELECT a FROM SystemAnnouncement a WHERE a.status IN ('SCHEDULED', 'PUBLISHING')
                AND a.publishAt <= :now ORDER BY a.publishAt, a.id
            """)
    List<SystemAnnouncement> due(Instant now, Pageable pageable);

    @Query("""
            SELECT a FROM SystemAnnouncement a WHERE a.kind = 'MAINTENANCE'
                AND a.status IN ('PUBLISHING', 'PUBLISHED') AND a.endsAt > :now
            ORDER BY a.startsAt, a.id
            """)
    List<SystemAnnouncement> maintenance(Instant now, Pageable pageable);
}
