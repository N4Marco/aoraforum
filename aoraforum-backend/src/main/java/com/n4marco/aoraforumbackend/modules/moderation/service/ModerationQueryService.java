package com.n4marco.aoraforumbackend.modules.moderation.service;

import com.n4marco.aoraforumbackend.core.repository.SystemConfigRepository;
import com.n4marco.aoraforumbackend.integration.media.repository.MediaAssetRepository;
import com.n4marco.aoraforumbackend.integration.media.service.MediaService;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.auth.repository.RoleAssignmentRepository;
import com.n4marco.aoraforumbackend.modules.content.dto.PostMediaResponse;
import com.n4marco.aoraforumbackend.modules.content.service.PostAccessService;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRevisionRepository;
import com.n4marco.aoraforumbackend.modules.moderation.dto.AppealResponse;
import com.n4marco.aoraforumbackend.modules.moderation.dto.AccountRestrictionResponse;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ModerationActionResponse;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ModerationCaseResponse;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ModerationPostReference;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ModerationDecisionSummary;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ReportResponse;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ViolationPolicyResponse;
import com.n4marco.aoraforumbackend.modules.moderation.entity.Appeal;
import com.n4marco.aoraforumbackend.modules.moderation.entity.ModerationAction;
import com.n4marco.aoraforumbackend.modules.moderation.entity.ModerationCase;
import com.n4marco.aoraforumbackend.modules.moderation.entity.Report;
import com.n4marco.aoraforumbackend.modules.moderation.repository.AccountRestrictionRepository;
import com.n4marco.aoraforumbackend.modules.moderation.repository.AppealRepository;
import com.n4marco.aoraforumbackend.modules.moderation.repository.ModerationActionRepository;
import com.n4marco.aoraforumbackend.modules.moderation.repository.ModerationCaseRepository;
import com.n4marco.aoraforumbackend.modules.moderation.repository.ReportRepository;
import com.n4marco.aoraforumbackend.modules.moderation.repository.ViolationPolicyRepository;
import com.n4marco.aoraforumbackend.modules.profile.repository.ProfileRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ModerationQueryService {

    private final ModerationCaseRepository cases;
    private final ReportRepository reports;
    private final ModerationActionRepository actions;
    private final AppealRepository appeals;
    private final AccountRestrictionRepository restrictions;
    private final ViolationPolicyRepository policies;
    private final PostAccessService access;
    private final RoleAssignmentRepository roles;
    private final ModerationTargetService targets;
    private final ProfileRepository profiles;
    private final CategoryRepository categories;
    private final MediaAssetRepository assets;
    private final MediaService media;
    private final PostRepository posts;
    private final PostRevisionRepository revisions;
    private final SystemConfigRepository configs;

    public int reportThreshold() {
        return ((Number) configs.findById("moderation.report_count_threshold").orElseThrow(() ->
                new IllegalStateException("Thiếu cấu hình hệ thống: moderation.report_count_threshold")).getValue().get("value")).intValue();
    }

    public List<ViolationPolicyResponse> policies() {
        return policies.findByActiveTrue().stream().map(p -> new ViolationPolicyResponse(
                p.getReason(), p.getSeverity())).toList();
    }

    public ModerationCase requireCase(UUID id) {
        return cases.findById(id).orElseThrow(() -> missing());
    }

    public void assertScope(UUID actor, ModerationCase value) {
        access.assertReviewer(actor, targets.get(value.getTargetId()).post().getCategoryId());
    }

    public void assertResolve(UUID actor, ModerationCase value) {
        assertScope(actor, value);
        if (!access.isAdmin(actor) && conflict(actor, value)) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_MODERATION_CONFLICT",
                    "QTV không được xử lý bài viết của mình hoặc báo cáo do mình gửi.");
        }
    }

    private boolean conflict(UUID actor, ModerationCase value) {
        return Objects.equals(actor, targets.get(value.getTargetId()).content().getAuthorId())
                || reports.existsByCaseIdAndReporterId(value.getId(), actor);
    }

    public boolean protectedAccount(UUID user) {
        return user != null && roles.findActiveAssignments(user, Instant.now()).stream()
                .anyMatch(role -> Set.of("ADMIN", "MODERATOR").contains(role.getRole().getCode()));
    }

    public List<ModerationCaseResponse> queue(UUID actor, int page) {
        checkPage(page);
        Set<UUID> scope = access.reviewCategories(actor);
        return scope.isEmpty() ? List.of() : cases.queue(scope, reportThreshold(), PageRequest.of(page, 10)).stream()
                .map(value -> response(value, actor, false)).toList();
    }

    public ModerationCaseResponse detail(UUID id, UUID actor) {
        ModerationCase value = requireCase(id);
        assertScope(actor, value);
        return response(value, actor, true);
    }

    public List<ModerationCaseResponse> targetHistory(UUID targetId, UUID actor, int page) {
        checkPage(page);
        access.assertReviewer(actor, targets.get(targetId).post().getCategoryId());
        return cases.findByTargetIdAndStatusOrderByResolvedAtDescIdDesc(targetId, "RESOLVED", PageRequest.of(page, 10))
                .stream().map(value -> response(value, actor, true)).toList();
    }

    private ModerationCaseResponse response(ModerationCase value, UUID actor, boolean detail) {
        ModerationTargetService.Target target = targets.get(value.getTargetId());
        return new ModerationCaseResponse(value.getId(), target.post().getId(),
                String.valueOf(targets.snapshot(target).get("title")),
                target.content().getAuthorId() == null ? "[Tài khoản đã xóa]" :
                        profiles.findById(target.content().getAuthorId()).map(p -> p.getDisplayName()).orElse("[Tài khoản đã xóa]"),
                categories.findById(target.post().getCategoryId()).orElseThrow().getName(),
                value.getStatus(), value.getSeverity(), value.getReportCount(),
                value.getVersion(), value.getClaimedBy(), value.getOpenedAt(),
                !value.getStatus().equals("RESOLVED")
                        && (value.getReportCount() >= reportThreshold() || value.getStatus().equals("UNDER_REVIEW"))
                        && (access.isAdmin(actor) || (!conflict(actor, value)
                            && (value.getClaimedBy() == null || value.getClaimedBy().equals(actor)))),
                detail ? reports.findByCaseIdOrderBySubmittedAtAsc(value.getId()).stream().map(report -> report(report, actor)).toList() : List.of(),
                detail ? actions.findByCaseIdOrderByDecidedAtDesc(value.getId()).stream().map(a -> action(a, actor)).toList() : List.of());
    }

    public ReportResponse report(Report value, UUID actor) {
        ModerationAction decision = value.getResolvedAt() == null || value.getCaseId() == null ? null
                : actions.findByCaseIdOrderByDecidedAtDesc(value.getCaseId()).stream()
                        .filter(action -> !Set.of("COMPENSATE_APPEAL", "UNLOCK_ACCOUNT", "MARK_FALSE_REPORT").contains(action.getType()))
                        .findFirst().orElse(null);
        ModerationDecisionSummary resolution = decision == null ? null : new ModerationDecisionSummary(
                decision.getType(), decision.getReason(), actorName(decision.getActorId()),
                decision.getDecidedAt(), decision.getReversedAt() != null);
        String title = decision == null ? "[Bài viết không còn khả dụng]"
                : String.valueOf(decision.getBeforeState().getOrDefault("title", "[Bài viết không còn khả dụng]"));
        return new ReportResponse(value.getId(), Set.copyOf(value.getReasons()), value.getDetails(),
                value.getStatus(), value.getSubmittedAt(), postReference(value.getTargetId(), actor, title), resolution);
    }

    public List<ReportResponse> myReports(UUID actor, int page) {
        checkPage(page);
        return reports.findByReporterIdOrderBySubmittedAtDescIdDesc(actor, PageRequest.of(page, 10))
                .stream().map(value -> report(value, actor)).toList();
    }

    public ModerationActionResponse action(ModerationAction value, UUID actor) {
        ModerationCase origin = requireCase(value.getCaseId());
        UUID target = origin.getTargetId();
        Map<String, Object> beforeState = value.getBeforeState();
        Instant appealUntil = Set.of("RESTORE_PUBLISHED", "COMPENSATE_APPEAL", "UNLOCK_ACCOUNT").contains(value.getType())
                ? null : value.getDecidedAt().plus(Duration.ofDays(30));
        AccountRestrictionResponse restriction = restrictions.findBySourceActionId(value.getId()).stream().findFirst()
                .map(item -> new AccountRestrictionResponse(item.getType(),
                        item.getStatus().equals("ACTIVE") && item.getEndsAt() != null && !item.getEndsAt().isAfter(Instant.now())
                                ? "EXPIRED" : item.getStatus(), item.getEndsAt())).orElse(null);
        boolean canAppeal = Objects.equals(actor, value.getAffectedUserId()) && value.getReversedAt() == null
                && !Set.of("RESTORE_PUBLISHED", "COMPENSATE_APPEAL", "UNLOCK_ACCOUNT").contains(value.getType())
                && value.getDecidedAt().plus(Duration.ofDays(30)).isAfter(Instant.now())
                && !appeals.existsByActionIdAndStatus(value.getId(), "PENDING");
        return new ModerationActionResponse(value.getId(), value.getCaseId(),
                postReference(target, actor, String.valueOf(beforeState.getOrDefault("title", "[Bài viết không còn khả dụng]"))),
                actorName(value.getActorId()),
                origin.getSeverity(), value.getType(), value.getReason(),
                value.getDecidedAt(), value.getReversedAt(),
                targets.enrichSnapshot(beforeState, target),
                canAppeal,
                access.isAdmin(actor) && restrictions.findBySourceActionId(value.getId()).stream()
                        .anyMatch(r -> r.getType().equals("ACCOUNT_BAN") && r.getStatus().equals("ACTIVE")
                                && (r.getEndsAt() == null || r.getEndsAt().isAfter(Instant.now()))),
                appealUntil, restriction);
    }

    public ModerationActionResponse actionDetail(UUID id, UUID actor) {
        ModerationAction value = actions.findById(id).orElseThrow(ModerationQueryService::missing);
        if (!Objects.equals(value.getAffectedUserId(), actor)) {
            assertScope(actor, requireCase(value.getCaseId()));
        }
        return action(value, actor);
    }

    public List<ModerationActionResponse> sanctions(UUID actor, UUID postId, int page) {
        checkPage(page);
        if (postId != null) {
            return actions.forPostAndUser(postId, actor, PageRequest.of(page, 10)).stream()
                    .map(value -> action(value, actor)).toList();
        }
        return actions.findByAffectedUserIdOrderByDecidedAtDescIdDesc(actor, PageRequest.of(page, 10))
                .stream().map(a -> action(a, actor)).toList();
    }

    public List<AppealResponse> appealQueue(UUID actor, int page) {
        checkPage(page);
        Set<UUID> scope = access.reviewCategories(actor);
        return scope.isEmpty() ? List.of() : appeals.queue(scope, PageRequest.of(page, 10)).stream()
                .map(a -> appeal(a, actor)).toList();
    }

    public List<AppealResponse> myAppeals(UUID actor, UUID postId, int page) {
        checkPage(page);
        if (postId != null) {
            return appeals.forPostAndAppellant(postId, actor, PageRequest.of(page, 10)).stream()
                    .map(value -> appeal(value, actor)).toList();
        }
        return appeals.findByAppellantIdOrderBySubmittedAtDescIdDesc(actor, PageRequest.of(page, 10)).stream()
                .map(a -> appeal(a, actor)).toList();
    }

    public boolean canResolveAppeal(UUID actor, ModerationAction action) {
        if (access.isAdmin(actor)) {
            return true;
        }
        ModerationCase origin = requireCase(action.getCaseId());
        if (!access.canReview(actor, targets.get(origin.getTargetId()).post().getCategoryId())
                || Objects.equals(actor, action.getActorId())
                || Objects.equals(actor, action.getAffectedUserId()) || conflict(actor, origin)) {
            return false;
        }
        return !protectedAccount(action.getAffectedUserId()) && !action.getType().equals("PERMANENT_BAN");
    }

    public AppealResponse appeal(Appeal value, UUID actor) {
        ModerationAction action = actions.findById(value.getActionId()).orElseThrow();
        ModerationCase origin = requireCase(action.getCaseId());
        boolean owner = value.getAppellantId().equals(actor);
        if (!owner) {
            assertScope(actor, origin);
        }
        boolean canResolve = value.getStatus().equals("PENDING") && action.getReversedAt() == null
                && canResolveAppeal(actor, action);
        String resolveBlockedReason = null;
        if (value.getStatus().equals("PENDING") && !canResolve) {
            if (action.getReversedAt() != null) {
                resolveBlockedReason = "Quyết định gốc đã được hoàn tác. Không thể xử lý lại.";
            } else if (!access.canReview(actor, targets.get(origin.getTargetId()).post().getCategoryId())) {
                resolveBlockedReason = "Khiếu nại đang chờ người kiểm duyệt có quyền trong chuyên mục xem xét.";
            } else if (Objects.equals(actor, action.getActorId()) || conflict(actor, origin)) {
                resolveBlockedReason = "QTV không được xử lý khiếu nại liên quan tới bài viết, báo cáo hoặc quyết định của mình. Cần QTV khác có quyền trong chuyên mục hoặc Admin xem xét.";
            } else {
                resolveBlockedReason = "Khiếu nại này cần Admin xử lý vì liên quan tới tài khoản quản trị hoặc khóa vĩnh viễn.";
            }
        }
        List<PostMediaResponse> images = value.getMediaIds().stream().map(id -> assets.findById(id).orElseThrow())
                .map(asset -> new PostMediaResponse(asset.getId(), asset.getType(),
                        media.publicUrl(asset.getObjectKey()), asset.getMimeType(), asset.getSizeBytes())).toList();
        return new AppealResponse(value.getId(),
                profiles.findById(value.getAppellantId()).map(p -> p.getDisplayName()).orElse("[Tài khoản đã xóa]"),
                value.getReason(), value.getStatus(), value.getResolution(),
                value.getSubmittedAt(), value.getVersion(), canResolve,
                action(action, actor), images,
                value.getResolverId() == null ? null : profiles.findById(value.getResolverId())
                        .map(p -> p.getDisplayName()).orElse("[Tài khoản đã xóa]"),
                value.getResolvedAt(), resolveBlockedReason);
    }

    private void checkPage(int page) {
        if (page < 0) {
            throw new IllegalArgumentException("Trang không hợp lệ.");
        }
    }

    private String actorName(UUID id) {
        return profiles.findById(id).map(profile -> profile.getDisplayName()).orElse("[Tài khoản đã xóa]");
    }

    private ModerationPostReference postReference(UUID id, UUID actor, String fallbackTitle) {
        return posts.findById(id).filter(post -> post.getPurgedAt() == null).map(post -> {
            String title = post.getPublishedRevisionId() == null ? fallbackTitle
                    : revisions.findById(post.getPublishedRevisionId()).map(revision -> revision.getTitle()).orElse(fallbackTitle);
            String route = null;
            if (post.getContent().getDeletedAt() == null && post.getStatus().equals("PUBLISHED")) {
                route = "/post";
            } else if (Objects.equals(actor, post.getContent().getAuthorId())) {
                route = "/post-manage";
            } else if (access.canReview(actor, post.getCategoryId())) {
                route = "/post-moderate";
            }
            return new ModerationPostReference(id, title, route);
        }).orElse(new ModerationPostReference(id, fallbackTitle, null));
    }

    public static AuthException missing() {
        return new AuthException(HttpStatus.NOT_FOUND, "ERR_MODERATION_NOT_FOUND", "Không tìm thấy hồ sơ xử lý.");
    }
}
