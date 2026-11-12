package com.n4marco.aoraforumbackend.modules.administration.service;

import com.n4marco.aoraforumbackend.core.entity.AuditLog;
import com.n4marco.aoraforumbackend.core.entity.SystemConfig;
import com.n4marco.aoraforumbackend.core.repository.AuditLogRepository;
import com.n4marco.aoraforumbackend.core.repository.SystemConfigRepository;
import com.n4marco.aoraforumbackend.modules.administration.dto.SystemSettingsRequest;
import com.n4marco.aoraforumbackend.modules.administration.dto.SystemSettingsResponse;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.content.repository.ContentItemRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.FeaturedPostRepository;
import com.n4marco.aoraforumbackend.modules.content.service.PostAccessService;
import com.n4marco.aoraforumbackend.modules.moderation.repository.ModerationCaseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SystemSettingsService {

    private final SystemConfigRepository configs;
    private final PostAccessService access;
    private final AuditLogRepository audits;
    private final ModerationCaseRepository cases;
    private final ContentItemRepository content;
    private final FeaturedPostRepository featured;

    public SystemSettingsResponse get(UUID actor) {
        assertAdmin(actor);
        var media = require("media.post");
        var featured = require("featured.max_per_route");
        var reports = require("moderation.report_count_threshold");
        String version = media.getUpdatedAt() + "|" + featured.getUpdatedAt() + "|" + reports.getUpdatedAt();
        return new SystemSettingsResponse(number(media, "maxCount"), number(media, "maxImageBytes"),
                number(media, "maxVideoCount"), number(media, "maxVideoBytes"), number(featured, "value"),
                number(reports, "value"), version);
    }

    @Transactional
    public SystemSettingsResponse update(UUID actor, SystemSettingsRequest request) {
        var before = get(actor);
        if (!before.version().equals(request.version())) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_SYSTEM_CONFIG_VERSION", "Cấu hình đã thay đổi. Hãy tải lại trước khi lưu.");
        }
        if (request.maxVideoCount() > request.maxMediaCount()) {
            throw new AuthException(HttpStatus.BAD_REQUEST, "ERR_SYSTEM_CONFIG_VALIDATION", "Số video không được vượt tổng số media.");
        }
        var media = require("media.post");
        Map<String, Object> nextMedia = new LinkedHashMap<>(media.getValue());
        nextMedia.put("maxCount", request.maxMediaCount());
        nextMedia.put("maxImageBytes", request.maxImageBytes());
        nextMedia.put("maxVideoCount", request.maxVideoCount());
        nextMedia.put("maxVideoBytes", request.maxVideoBytes());
        media.update(nextMedia, actor);
        require("featured.max_per_route").update(Map.of("value", request.maxFeatured()), actor);
        require("moderation.report_count_threshold").update(Map.of("value", request.reportThreshold()), actor);
        if (request.maxFeatured() < before.maxFeatured()) {
            featured.findByRevokedAtIsNullAndPositionGreaterThanEqual(request.maxFeatured()).forEach(pin -> pin.revoke());
        }
        if (before.reportThreshold() != request.reportThreshold()) {
            for (var value : cases.findByStatus("OPEN")) {
                content.findById(value.getTargetId()).ifPresent(item ->
                        item.moderate(value.getReportCount() >= request.reportThreshold() ? "REPORTED" : "CLEAN"));
            }
        }
        configs.flush();
        var after = get(actor);
        audits.save(AuditLog.create(actor, "system-config:update", "SYSTEM_CONFIG", null, snapshot(before), snapshot(after)));
        return after;
    }

    private Map<String, Object> snapshot(SystemSettingsResponse value) {
        return Map.of("maxMediaCount", value.maxMediaCount(), "maxImageBytes", value.maxImageBytes(),
                "maxVideoCount", value.maxVideoCount(), "maxVideoBytes", value.maxVideoBytes(),
                "maxFeatured", value.maxFeatured(), "reportThreshold", value.reportThreshold());
    }

    private int number(SystemConfig config, String field) {
        return ((Number) config.getValue().get(field)).intValue();
    }

    private SystemConfig require(String key) {
        return configs.findById(key).orElseThrow(() -> new IllegalStateException("Thiếu cấu hình hệ thống: " + key));
    }

    private void assertAdmin(UUID actor) {
        if (!access.isAdmin(actor)) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_ADMIN_REQUIRED", "Chỉ Admin được thay đổi cấu hình hệ thống.");
        }
    }
}
