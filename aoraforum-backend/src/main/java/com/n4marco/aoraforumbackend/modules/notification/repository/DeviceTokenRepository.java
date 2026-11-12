package com.n4marco.aoraforumbackend.modules.notification.repository;

import com.n4marco.aoraforumbackend.modules.notification.entity.DeviceToken;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DeviceTokenRepository extends JpaRepository<DeviceToken, UUID> {

    Optional<DeviceToken> findByTokenHash(String hash);

    List<DeviceToken> findByDeviceIdAndStatus(UUID device, String status);

    List<DeviceToken> findByDeviceUserIdAndStatus(UUID user, String status);

    @Query("""
            SELECT token FROM DeviceToken token JOIN FETCH token.device device
            WHERE device.user.id = :user AND token.status = 'ACTIVE'
              AND device.user.status = com.n4marco.aoraforumbackend.modules.auth.enums.UserStatus.ACTIVE
            """)
    List<DeviceToken> recipients(UUID user);
}
