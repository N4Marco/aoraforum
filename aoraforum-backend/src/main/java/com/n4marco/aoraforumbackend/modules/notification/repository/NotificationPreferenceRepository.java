package com.n4marco.aoraforumbackend.modules.notification.repository;

import com.n4marco.aoraforumbackend.modules.notification.entity.NotificationPreference;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface NotificationPreferenceRepository extends JpaRepository<NotificationPreference, UUID> {
}
