package com.n4marco.aoraforumbackend.modules.notification.dto;

import com.n4marco.aoraforumbackend.modules.notification.entity.SystemAnnouncement;

import java.time.Instant;
import java.util.UUID;

public record AnnouncementResponse(UUID id, String title, String body, String kind, String status,
                                   Instant publishAt, Instant startsAt, Instant endsAt, Instant publishedAt,
                                   Instant createdAt, String authorName, int recipientCount, long version,
                                   boolean canEdit, boolean canCancel, String cancelReason) {

    public static AnnouncementResponse from(SystemAnnouncement value, String authorName, boolean administrator) {
        boolean scheduled = value.getStatus().equals("SCHEDULED");
        boolean upcomingMaintenance = value.getKind().equals("MAINTENANCE") && value.getEndsAt().isAfter(Instant.now())
                && value.getStatus().equals("PUBLISHED");
        return new AnnouncementResponse(value.getId(), value.getTitle(), value.getBody(), value.getKind(), value.getStatus(),
                value.getPublishAt(), value.getStartsAt(), value.getEndsAt(), value.getPublishedAt(), value.getCreatedAt(),
                authorName, value.getRecipientCount(), value.getVersion(), administrator && scheduled,
                administrator && (scheduled || upcomingMaintenance), value.getCancelReason());
    }
}
