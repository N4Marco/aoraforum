package com.n4marco.aoraforumbackend.modules.notification.service;

import com.n4marco.aoraforumbackend.core.entity.AuditLog;
import com.n4marco.aoraforumbackend.core.repository.AuditLogRepository;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.UserRepository;
import com.n4marco.aoraforumbackend.modules.content.service.PostAccessService;
import com.n4marco.aoraforumbackend.modules.notification.dto.AnnouncementCancelRequest;
import com.n4marco.aoraforumbackend.modules.notification.dto.AnnouncementPageResponse;
import com.n4marco.aoraforumbackend.modules.notification.dto.AnnouncementRequest;
import com.n4marco.aoraforumbackend.modules.notification.dto.AnnouncementResponse;
import com.n4marco.aoraforumbackend.modules.notification.entity.SystemAnnouncement;
import com.n4marco.aoraforumbackend.modules.notification.repository.SystemAnnouncementRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AnnouncementService {

    private final SystemAnnouncementRepository announcements;
    private final UserRepository users;
    private final PostAccessService access;
    private final AuditLogRepository audits;

    public AnnouncementPageResponse list(UUID actor, String status, int page) {
        assertAdmin(actor);
        if (page < 0 || !Set.of("", "SCHEDULED", "PUBLISHING", "PUBLISHED", "CANCELED").contains(status)) {
            throw invalid("Bộ lọc thông báo không hợp lệ.");
        }
        var found = announcements.list(status, PageRequest.of(page, 10));
        return new AnnouncementPageResponse(found.stream().map(value -> response(value, true)).toList(), found.hasNext());
    }

    public AnnouncementResponse detail(UUID id, UUID actor, boolean admin) {
        if (admin) {
            assertAdmin(actor);
        }
        var value = require(id);
        if (!admin && value.getPublishedAt() == null) {
            throw missing();
        }
        return response(value, admin);
    }

    public List<AnnouncementResponse> maintenance() {
        return announcements.maintenance(Instant.now(), PageRequest.of(0, 1)).stream().map(value -> response(value, false)).toList();
    }

    @Transactional
    public AnnouncementResponse save(UUID id, UUID actor, AnnouncementRequest request) {
        assertAdmin(actor);
        var existing = announcements.findById(id).orElse(null);
        if (existing != null && existing.matches(request)) {
            return response(existing, true);
        }
        if (existing != null && (!existing.getStatus().equals("SCHEDULED") || existing.getVersion() != request.version())) {
            throw conflict();
        }
        if (existing == null && request.version() != 0) {
            throw conflict();
        }
        if (request.kind().equals("MAINTENANCE")) {
            if (request.startsAt() == null || request.endsAt() == null || !request.startsAt().isAfter(Instant.now())
                    || !request.endsAt().isAfter(request.startsAt()) || request.startsAt().isBefore(request.publishAt())) {
                throw invalid("Lịch bảo trì cần bắt đầu trong tương lai, kết thúc sau lúc bắt đầu và gửi thông báo trước khi bắt đầu.");
            }
        } else if (!request.kind().equals("GENERAL") || request.startsAt() != null || request.endsAt() != null) {
            throw invalid("Loại thông báo hoặc thời gian không hợp lệ.");
        }
        if (request.publishAt().isBefore(Instant.now().minusSeconds(60))) {
            throw invalid("Thời gian gửi thông báo không được ở quá khứ.");
        }
        var before = existing == null ? Map.<String, Object>of() : snapshot(existing);
        var value = existing == null ? SystemAnnouncement.create(id, actor, request) : existing;
        if (existing != null) {
            value.update(request);
        }
        announcements.saveAndFlush(value);
        audits.save(AuditLog.create(actor, existing == null ? "announcement:create" : "announcement:update", "ANNOUNCEMENT", id, before, snapshot(value)));
        return response(value, true);
    }

    @Transactional
    public AnnouncementResponse cancel(UUID id, UUID actor, AnnouncementCancelRequest request) {
        assertAdmin(actor);
        var value = require(id);
        if (!response(value, true).canCancel() || value.getVersion() != request.version()) {
            throw conflict();
        }
        var before = snapshot(value);
        boolean published = value.getPublishedAt() != null;
        value.cancel(request.reason());
        if (published && value.getKind().equals("MAINTENANCE")) {
            announcements.save(SystemAnnouncement.cancellation(value, actor, request.reason()));
        }
        announcements.flush();
        audits.save(AuditLog.create(actor, "announcement:cancel", "ANNOUNCEMENT", id, before, snapshot(value)));
        return response(value, true);
    }

    private AnnouncementResponse response(SystemAnnouncement value, boolean admin) {
        String author = users.findById(value.getAuthorId()).map(user -> user.getUsername()).orElse("Admin");
        return response(value, author, admin, Instant.now());
    }

    static AnnouncementResponse response(SystemAnnouncement value, String author, boolean admin, Instant now) {
        boolean scheduled = value.getStatus().equals("SCHEDULED");
        boolean upcomingMaintenance = value.getKind().equals("MAINTENANCE") && value.getEndsAt().isAfter(now)
                && value.getStatus().equals("PUBLISHED");
        return AnnouncementResponse.from(value, author, admin && scheduled, admin && (scheduled || upcomingMaintenance));
    }

    private Map<String, Object> snapshot(SystemAnnouncement value) {
        return Map.of("title", value.getTitle(), "body", value.getBody(), "kind", value.getKind(), "status", value.getStatus(),
                "publishAt", value.getPublishAt().toString(), "startsAt", value.getStartsAt() == null ? "" : value.getStartsAt().toString(),
                "endsAt", value.getEndsAt() == null ? "" : value.getEndsAt().toString(),
                "cancelReason", value.getCancelReason() == null ? "" : value.getCancelReason());
    }

    private SystemAnnouncement require(UUID id) {
        return announcements.findById(id).orElseThrow(this::missing);
    }

    private void assertAdmin(UUID actor) {
        if (!access.isAdmin(actor)) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_ADMIN_REQUIRED", "Chỉ Admin được quản lý thông báo toàn hệ thống.");
        }
    }

    private AuthException invalid(String message) {
        return new AuthException(HttpStatus.BAD_REQUEST, "ERR_ANNOUNCEMENT_VALIDATION", message);
    }

    private AuthException conflict() {
        return new AuthException(HttpStatus.CONFLICT, "ERR_ANNOUNCEMENT_VERSION", "Lịch đã thay đổi hoặc đang được gửi. Hãy tải lại trước khi thao tác.");
    }

    private AuthException missing() {
        return new AuthException(HttpStatus.NOT_FOUND, "ERR_ANNOUNCEMENT_NOT_FOUND", "Thông báo không còn khả dụng.");
    }
}
