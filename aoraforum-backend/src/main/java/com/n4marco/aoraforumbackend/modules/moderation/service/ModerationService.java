package com.n4marco.aoraforumbackend.modules.moderation.service;

import com.n4marco.aoraforumbackend.core.entity.AuditLog;
import com.n4marco.aoraforumbackend.core.repository.AuditLogRepository;
import com.n4marco.aoraforumbackend.integration.media.repository.MediaAssetRepository;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.content.repository.FeaturedPostRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRepository;
import com.n4marco.aoraforumbackend.modules.content.service.PostAccessService;
import com.n4marco.aoraforumbackend.modules.moderation.dto.AppealDecisionRequest;
import com.n4marco.aoraforumbackend.modules.moderation.dto.AppealRequest;
import com.n4marco.aoraforumbackend.modules.moderation.dto.AppealResponse;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ModerationCaseResponse;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ModerationDecisionRequest;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ReportRequest;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ReportResponse;
import com.n4marco.aoraforumbackend.modules.moderation.entity.AccountRestriction;
import com.n4marco.aoraforumbackend.modules.moderation.entity.Appeal;
import com.n4marco.aoraforumbackend.modules.moderation.entity.ModerationAction;
import com.n4marco.aoraforumbackend.modules.moderation.entity.ModerationCase;
import com.n4marco.aoraforumbackend.modules.moderation.entity.Report;
import com.n4marco.aoraforumbackend.modules.moderation.entity.ViolationPolicy;
import com.n4marco.aoraforumbackend.modules.moderation.repository.AccountRestrictionRepository;
import com.n4marco.aoraforumbackend.modules.moderation.repository.AppealRepository;
import com.n4marco.aoraforumbackend.modules.moderation.repository.ModerationActionRepository;
import com.n4marco.aoraforumbackend.modules.moderation.repository.ModerationCaseRepository;
import com.n4marco.aoraforumbackend.modules.moderation.repository.ReportRepository;
import com.n4marco.aoraforumbackend.modules.moderation.repository.ViolationPolicyRepository;
import com.n4marco.aoraforumbackend.modules.notification.entity.Notification;
import com.n4marco.aoraforumbackend.modules.notification.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class ModerationService {

    private final ModerationCaseRepository cases;
    private final ReportRepository reports;
    private final ModerationActionRepository actions;
    private final AppealRepository appeals;
    private final ViolationPolicyRepository policies;
    private final AccountRestrictionRepository restrictions;
    private final ModerationTargetService targets;
    private final ModerationQueryService query;
    private final PostAccessService access;
    private final AuditLogRepository audits;
    private final NotificationRepository notifications;
    private final MediaAssetRepository assets;
    private final FeaturedPostRepository featured;
    private final PostRepository posts;

    public ReportResponse report(UUID actor, ReportRequest request) {
        ModerationTargetService.Target target = targets.get(request.targetId());
        boolean ownContent = Objects.equals(actor, target.content().getAuthorId());
        if (!targets.publicContent(target) || (ownContent && !access.isAdmin(actor))) {
            throw bad("Không thể báo cáo nội dung này.");
        }
        List<ViolationPolicy> selected = policies.findAllById(request.reasons());
        if (selected.size() != request.reasons().size() || selected.stream().anyMatch(p -> !p.isActive())) {
            throw bad("Lý do báo cáo không hợp lệ.");
        }
        ModerationCase value = cases.findByTargetIdAndStatusNot(request.targetId(), "RESOLVED").orElseGet(() -> {
            ModerationCase created = new ModerationCase();
            created.setTargetId(request.targetId());
            return cases.save(created);
        });
        if (reports.existsByCaseIdAndReporterId(value.getId(), actor)) {
            throw conflict("Bạn đã báo cáo nội dung này trong đợt đang chờ xử lý.");
        }
        Report report = new Report();
        report.setReporterId(actor);
        report.setTargetId(request.targetId());
        report.setCaseId(value.getId());
        report.setDetails(request.details());
        report.setReasons(Set.copyOf(request.reasons()));
        reports.save(report);
        value.setReportCount(value.getReportCount() + 1);
        List<String> priorities = List.of("LOW", "MANUAL_REVIEW", "MEDIUM", "HIGH", "CRITICAL");
        String severity = selected.stream().map(ViolationPolicy::getSeverity)
                .max(Comparator.comparingInt(priorities::indexOf)).orElse("LOW");
        if (priorities.indexOf(severity) > priorities.indexOf(value.getSeverity())) {
            value.setSeverity(severity);
        }
        target.content().moderate(value.getStatus().equals("UNDER_REVIEW") ? "UNDER_REVIEW" : "REPORTED");
        cases.flush();
        return query.report(report, actor);
    }

    public ModerationCaseResponse start(UUID actor, UUID targetId) {
        ModerationTargetService.Target target = targets.get(targetId);
        access.assertReviewer(actor, target.post().getCategoryId());
        if (!targets.publicContent(target)) {
            throw bad("Nội dung không còn công khai.");
        }
        ModerationCase value = cases.findByTargetIdAndStatusNot(targetId, "RESOLVED").orElseGet(() -> {
            ModerationCase created = new ModerationCase();
            created.setTargetId(targetId);
            return cases.save(created);
        });
        query.assertResolve(actor, value);
        target.content().moderate("REPORTED");
        cases.flush();
        audit(actor, "moderation:start", value.getId(), Map.of(), Map.of("targetId", targetId));
        return query.detail(value.getId(), actor);
    }

    public ModerationCaseResponse claim(UUID actor, UUID id, long version) {
        ModerationCase value = query.requireCase(id);
        query.assertResolve(actor, value);
        assertOpen(value, version, actor);
        value.setClaimedBy(actor);
        value.setClaimedAt(Instant.now());
        value.setStatus("UNDER_REVIEW");
        targets.get(value.getTargetId()).content().moderate("UNDER_REVIEW");
        cases.flush();
        audit(actor, "moderation:claim", id, Map.of(), Map.of("claimedBy", actor));
        return query.detail(id, actor);
    }

    public ModerationCaseResponse decide(UUID actor, UUID id, ModerationDecisionRequest request) {
        ModerationCase value = query.requireCase(id);
        query.assertResolve(actor, value);
        assertOpen(value, request.version(), actor);
        Set<String> allowed = Set.of("RESTORE_PUBLISHED", "FORCE_SPOILER", "SOFT_DELETE_CONTENT", "WARN",
                "MUTE_3_DAYS", "MUTE_7_DAYS", "MUTE_30_DAYS", "TEMPORARY_BAN", "PERMANENT_BAN");
        if (!allowed.contains(request.action()) || !Set.of("LOW", "MEDIUM", "HIGH", "CRITICAL", "MANUAL_REVIEW").contains(request.severity())) {
            throw bad("Quyết định hoặc mức độ vi phạm không hợp lệ.");
        }
        boolean dismissed = request.action().equals("RESTORE_PUBLISHED");
        ModerationTargetService.Target target = targets.get(value.getTargetId());
        UUID affected = target.content().getAuthorId();
        boolean accountPenalty = request.action().startsWith("MUTE_") || request.action().endsWith("_BAN");
        if (accountPenalty && affected == null) {
            throw bad("Tài khoản đã bị xóa.");
        }
        if ((!dismissed && query.protectedAccount(affected)
                || request.action().equals("PERMANENT_BAN"))
                && !access.isAdmin(actor)) {
            throw forbidden("Chỉ Admin được xử phạt tài khoản quản trị hoặc khóa vĩnh viễn.");
        }
        if (!targets.publicContent(target)) {
            throw conflict("Nội dung đã thay đổi hoặc bị gỡ. Hãy tải lại hồ sơ.");
        }
        Map<String, Object> before = targets.snapshot(target);
        ModerationAction action = new ModerationAction();
        action.setCaseId(id);
        action.setActorId(actor);
        action.setAffectedUserId(affected);
        action.setType(request.action());
        action.setReason(request.reason().trim());
        action.setBeforeState(before);
        action.setAfterState(before);
        action = actions.save(action);
        if (request.action().equals("FORCE_SPOILER")) {
            targets.spoiler(target, true);
        }
        if (request.action().equals("SOFT_DELETE_CONTENT") || accountPenalty) {
            targets.hide(target, actor);
            featured.findByPostIdAndRevokedAtIsNull(target.post().getId()).forEach(pin -> pin.revoke());
        }
        if (accountPenalty) {
            AccountRestriction restriction = new AccountRestriction();
            restriction.setId(UUID.randomUUID());
            restriction.setUserId(affected);
            restriction.setSourceActionId(action.getId());
            restriction.setType(request.action().endsWith("_BAN") ? "ACCOUNT_BAN" : "INTERACTION_MUTE");
            restriction.setScopeType(request.action().endsWith("_BAN") ? "GLOBAL" : "CATEGORY");
            restriction.setCategoryId(request.action().endsWith("_BAN") ? null : target.post().getCategoryId());
            restriction.setStatus("ACTIVE");
            restriction.setStartsAt(Instant.now());
            int days = switch (request.action()) {
                case "MUTE_3_DAYS" -> 3;
                case "MUTE_7_DAYS" -> 7;
                default -> 30;
            };
            restriction.setEndsAt(request.action().equals("PERMANENT_BAN") ? null : Instant.now().plus(Duration.ofDays(days)));
            restrictions.save(restriction);
        }
        value.setStatus("RESOLVED");
        value.setSeverity(request.severity());
        value.setResolvedAt(Instant.now());
        target.content().moderate("CLEAN");
        List<Report> grouped = reports.findByCaseIdOrderBySubmittedAtAsc(id);
        for (Report report : grouped) {
            report.setStatus(dismissed ? "REJECTED" : "UPHELD");
            report.setResolvedAt(Instant.now());
        }
        posts.flush();
        action.setAfterState(targets.snapshot(target));
        actions.flush();
        audit(actor, "moderation:resolve", id, Map.of("status", before.get("status")),
                Map.of("actionId", action.getId(), "action", request.action(), "reason", request.reason()));
        if (affected != null && !dismissed) {
            notify(affected, action.getId(), "MODERATION_ACTION", action.getId(), request.reason());
        }
        return query.detail(id, actor);
    }

    public AppealResponse appeal(UUID actor, AppealRequest request) {
        ModerationAction action = actions.findById(request.actionId()).orElseThrow(ModerationQueryService::missing);
        if (!query.action(action, actor).canAppeal()) {
            throw forbidden("Bạn không thể khiếu nại quyết định này hoặc đã có đơn đang chờ.");
        }
        if (request.mediaIds().stream().distinct().count() != request.mediaIds().size()) {
            throw bad("Ảnh đính kèm bị trùng.");
        }
        Appeal value = new Appeal();
        value.setActionId(action.getId());
        value.setAppellantId(actor);
        value.setReason(request.reason().trim());
        for (UUID id : request.mediaIds()) {
            var asset = assets.findById(id).orElseThrow(ModerationQueryService::missing);
            if (!asset.getOwnerId().equals(actor) || !asset.getType().equals("IMAGE")
                    || !asset.getStatus().equals("ACTIVE") || !asset.getObjectKey().startsWith("appeals/")) {
                throw bad("Ảnh khiếu nại không hợp lệ.");
            }
            asset.retainReference();
            value.getMediaIds().add(id);
        }
        appeals.saveAndFlush(value);
        audit(actor, "appeal:create", value.getId(), Map.of(), Map.of("actionId", action.getId()));
        return query.appeal(value, actor);
    }

    public AppealResponse resolveAppeal(UUID actor, UUID id, AppealDecisionRequest request) {
        Appeal appeal = appeals.findById(id).orElseThrow(ModerationQueryService::missing);
        ModerationAction action = actions.findById(appeal.getActionId()).orElseThrow();
        ModerationCase origin = query.requireCase(action.getCaseId());
        query.assertScope(actor, origin);
        if (!appeal.getStatus().equals("PENDING") || appeal.getVersion() != request.version() || action.getReversedAt() != null) {
            throw conflict("Đơn hoặc quyết định đã được xử lý. Hãy tải lại.");
        }
        if (!query.canResolveAppeal(actor, action)) {
            throw forbidden("Bạn không có quyền xử lý khiếu nại này do xung đột lợi ích hoặc quyết định cần Admin xem xét.");
        }
        if (request.accept()) {
            if (Set.of("FORCE_SPOILER", "SOFT_DELETE_CONTENT", "MUTE_3_DAYS", "MUTE_7_DAYS", "MUTE_30_DAYS", "TEMPORARY_BAN", "PERMANENT_BAN").contains(action.getType())) {
                ModerationTargetService.Target target = targets.get(origin.getTargetId());
                Map<String, Object> current = targets.snapshot(target);
                if (actions.newerAction(origin.getTargetId(), action.getDecidedAt())
                        || cases.findByTargetIdAndStatusNot(origin.getTargetId(), "RESOLVED").isPresent()
                        || ((Number) current.get("version")).longValue() != ((Number) action.getAfterState().get("version")).longValue()
                        || !Objects.equals(current.get("status"), action.getAfterState().get("status"))
                        || !Objects.equals(current.get("revisionId"), action.getAfterState().get("revisionId"))
                        || !Objects.equals(current.get("spoiler"), action.getAfterState().get("spoiler"))) {
                    throw conflict("Nội dung đã có thay đổi khác. Không thể tự ghi đè trạng thái hiện tại.");
                }
                targets.restore(target, action.getBeforeState());
            }
            restrictions.findBySourceActionId(action.getId()).forEach(restriction -> {
                restriction.setStatus("REVOKED");
                restriction.setRevokedAt(Instant.now());
            });
            action.setReversedAt(Instant.now());
            ModerationAction compensation = new ModerationAction();
            compensation.setCaseId(origin.getId());
            compensation.setActorId(actor);
            compensation.setAffectedUserId(appeal.getAppellantId());
            compensation.setType("COMPENSATE_APPEAL");
            compensation.setReason(request.reason().trim());
            compensation.setBeforeState(action.getAfterState());
            compensation.setAfterState(action.getBeforeState());
            actions.save(compensation);
        }
        appeal.setStatus(request.accept() ? "ACCEPTED" : "REJECTED");
        appeal.setResolverId(actor);
        appeal.setResolution(request.reason().trim());
        appeal.setResolvedAt(Instant.now());
        appeals.flush();
        audit(actor, "appeal:resolve", id, Map.of("status", "PENDING"), Map.of("status", appeal.getStatus(), "reason", request.reason()));
        notify(appeal.getAppellantId(), appeal.getId(), "APPEAL_RESULT", action.getId(), request.reason());
        return query.appeal(appeal, actor);
    }

    public void unlockAccount(UUID actor, UUID id, String reason) {
        if (!access.isAdmin(actor)) {
            throw forbidden("Chỉ Admin được mở khóa tài khoản.");
        }
        ModerationAction original = actions.findById(id).orElseThrow(ModerationQueryService::missing);
        query.assertResolve(actor, query.requireCase(original.getCaseId()));
        if (!query.action(original, actor).canUnlockAccount()) {
            throw conflict("Hạn chế tài khoản đã hết hạn hoặc được gỡ.");
        }
        restrictions.findBySourceActionId(id).stream()
                .filter(r -> r.getType().equals("ACCOUNT_BAN") && r.getStatus().equals("ACTIVE"))
                .forEach(r -> {
                    r.setStatus("REVOKED");
                    r.setRevokedAt(Instant.now());
                });
        ModerationAction unlock = new ModerationAction();
        unlock.setCaseId(original.getCaseId());
        unlock.setActorId(actor);
        unlock.setAffectedUserId(original.getAffectedUserId());
        unlock.setType("UNLOCK_ACCOUNT");
        unlock.setReason(reason.trim());
        unlock.setBeforeState(Map.of("sourceActionId", id.toString(), "banned", true));
        unlock.setAfterState(Map.of("sourceActionId", id.toString(), "banned", false));
        actions.saveAndFlush(unlock);
        audit(actor, "moderation:unlock-account", id, unlock.getBeforeState(), unlock.getAfterState());
        notify(original.getAffectedUserId(), unlock.getId(), "MODERATION_ACTION", unlock.getId(), reason);
    }

    private void assertOpen(ModerationCase value, long version, UUID actor) {
        if (value.getStatus().equals("RESOLVED") || value.getVersion() != version
                || (!access.isAdmin(actor) && value.getClaimedBy() != null && !value.getClaimedBy().equals(actor))) {
            throw conflict("Hồ sơ đã được người khác nhận hoặc xử lý. Hãy tải lại.");
        }
    }

    private void notify(UUID user, UUID event, String type, UUID action, String reason) {
        Map<String, Object> payload = new HashMap<>();
        payload.put("actionId", action.toString());
        payload.put("title", type.equals("APPEAL_RESULT") ? "Kết quả khiếu nại" : "Quyết định kiểm duyệt");
        payload.put("reason", reason);
        if (type.equals("APPEAL_RESULT")) {
            payload.put("appealId", event.toString());
        }
        notifications.save(Notification.moderation(user, event, type, payload));
    }

    private void audit(UUID actor, String type, UUID id, Map<String, Object> before, Map<String, Object> after) {
        audits.save(AuditLog.create(actor, type, "MODERATION", id, before, after));
    }

    private AuthException bad(String message) {
        return new AuthException(HttpStatus.BAD_REQUEST, "ERR_MODERATION_VALIDATION", message);
    }

    private AuthException conflict(String message) {
        return new AuthException(HttpStatus.CONFLICT, "ERR_MODERATION_STATE", message);
    }

    private AuthException forbidden(String message) {
        return new AuthException(HttpStatus.FORBIDDEN, "ERR_MODERATION_PERMISSION", message);
    }
}
