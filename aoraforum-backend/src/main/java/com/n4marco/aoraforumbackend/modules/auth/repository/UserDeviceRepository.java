package com.n4marco.aoraforumbackend.modules.auth.repository;

import com.n4marco.aoraforumbackend.modules.auth.entity.UserDevice;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface UserDeviceRepository extends JpaRepository<UserDevice, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            SELECT device
            FROM UserDevice device
            WHERE device.user.id = :userId
              AND device.installationId = :installationId
            """)
    Optional<UserDevice> findForUpdate(
            @Param("userId") UUID userId,
            @Param("installationId") String installationId
    );
}
