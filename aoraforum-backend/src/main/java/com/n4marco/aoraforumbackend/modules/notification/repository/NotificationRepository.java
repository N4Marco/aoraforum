package com.n4marco.aoraforumbackend.modules.notification.repository;

import com.n4marco.aoraforumbackend.modules.notification.entity.Notification;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {

    @Query("""
            SELECT n FROM Notification n
            WHERE n.pushStatus IN ('PENDING', 'RETRY', 'SENDING') AND n.pushAvailableAt <= :now AND n.expiresAt > :now
            ORDER BY n.pushAvailableAt, n.id
            """)
    List<Notification> pushReady(Instant now, Pageable pageable);

    List<Notification> findByExpiresAtLessThanEqual(Instant now, Pageable pageable);

    boolean existsByDedupeKey(String key);

    @Query(value = "SELECT * FROM notifications WHERE payload->>'postId' = :post", nativeQuery = true)
    List<Notification> forPost(String post);

    Optional<Notification> findByIdAndRecipientId(UUID id, UUID recipient);

    long countByRecipientIdAndReadAtIsNullAndExpiresAtAfter(UUID recipient, Instant now);

    List<Notification> findByRecipientIdAndReadAtIsNullAndExpiresAtAfter(UUID recipient, Instant now);

    @Query("""
            SELECT n FROM Notification n WHERE n.recipientId = :recipient AND n.expiresAt > :now
              AND (n.sentAt < :before OR (n.sentAt = :before AND n.id < :beforeId))
            ORDER BY n.sentAt DESC, n.id DESC
            """)
    List<Notification> page(UUID recipient, Instant now, Instant before, UUID beforeId, Pageable pageable);
}
