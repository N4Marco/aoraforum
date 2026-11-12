package com.n4marco.aoraforumbackend.modules.moderation.controller;

import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.integration.media.dto.MediaUploadResponse;
import com.n4marco.aoraforumbackend.integration.media.service.MediaService;
import com.n4marco.aoraforumbackend.modules.content.dto.PostMediaResponse;
import com.n4marco.aoraforumbackend.modules.moderation.dto.AccountUnlockRequest;
import com.n4marco.aoraforumbackend.modules.moderation.dto.AppealDecisionRequest;
import com.n4marco.aoraforumbackend.modules.moderation.dto.AppealRequest;
import com.n4marco.aoraforumbackend.modules.moderation.dto.AppealResponse;
import com.n4marco.aoraforumbackend.modules.moderation.dto.CaseVersionRequest;
import com.n4marco.aoraforumbackend.modules.moderation.dto.EvidenceUploadRequest;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ModerationActionResponse;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ModerationCaseResponse;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ModerationDecisionRequest;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ReportRequest;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ReportResponse;
import com.n4marco.aoraforumbackend.modules.moderation.dto.ViolationPolicyResponse;
import com.n4marco.aoraforumbackend.modules.moderation.repository.AppealRepository;
import com.n4marco.aoraforumbackend.modules.moderation.service.ModerationQueryService;
import com.n4marco.aoraforumbackend.modules.moderation.service.ModerationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/moderation")
@RequiredArgsConstructor
@PreAuthorize("isAuthenticated()")
public class ModerationController {

    private final ModerationService service;
    private final ModerationQueryService query;
    private final AppealRepository appeals;
    private final MediaService media;

    @GetMapping("/policies")
    public List<ViolationPolicyResponse> policies() {
        return query.policies();
    }

    @PostMapping("/reports")
    public ReportResponse report(@AuthenticationPrincipal AuthPrincipal actor, @Valid @RequestBody ReportRequest request) {
        return service.report(actor.userId(), request);
    }

    @GetMapping("/reports/mine")
    public List<ReportResponse> reports(@AuthenticationPrincipal AuthPrincipal actor, @RequestParam(defaultValue = "0") int page) {
        return query.myReports(actor.userId(), page);
    }

    @GetMapping("/cases")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public List<ModerationCaseResponse> queue(@AuthenticationPrincipal AuthPrincipal actor, @RequestParam(defaultValue = "0") int page) {
        return query.queue(actor.userId(), page);
    }

    @PostMapping("/cases/start/{targetId}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public ModerationCaseResponse start(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID targetId) {
        return service.start(actor.userId(), targetId);
    }

    @GetMapping("/cases/{id}")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public ModerationCaseResponse detail(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id) {
        return query.detail(id, actor.userId());
    }

    @GetMapping("/targets/{id}/history")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public List<ModerationCaseResponse> history(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id,
                                               @RequestParam(defaultValue = "0") int page) {
        return query.targetHistory(id, actor.userId(), page);
    }

    @PostMapping("/cases/{id}/claim")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public ModerationCaseResponse claim(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id,
                                         @Valid @RequestBody CaseVersionRequest request) {
        return service.claim(actor.userId(), id, request.version());
    }

    @PostMapping("/cases/{id}/resolve")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public ModerationCaseResponse resolve(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id,
                                           @Valid @RequestBody ModerationDecisionRequest request) {
        return service.decide(actor.userId(), id, request);
    }

    @GetMapping("/sanctions")
    public List<ModerationActionResponse> sanctions(@AuthenticationPrincipal AuthPrincipal actor,
                                                   @RequestParam(required = false) UUID postId,
                                                   @RequestParam(defaultValue = "0") int page) {
        return query.sanctions(actor.userId(), postId, page);
    }

    @GetMapping("/actions/{id}")
    public ModerationActionResponse action(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id) {
        return query.actionDetail(id, actor.userId());
    }

    @PostMapping("/actions/{id}/unlock")
    @PreAuthorize("hasRole('ADMIN')")
    public void unlockAccount(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id,
                               @Valid @RequestBody AccountUnlockRequest request) {
        service.unlockAccount(actor.userId(), id, request.reason());
    }

    @PostMapping("/appeals")
    public AppealResponse appeal(@AuthenticationPrincipal AuthPrincipal actor, @Valid @RequestBody AppealRequest request) {
        return service.appeal(actor.userId(), request);
    }

    @GetMapping("/appeals")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public List<AppealResponse> appealQueue(@AuthenticationPrincipal AuthPrincipal actor, @RequestParam(defaultValue = "0") int page) {
        return query.appealQueue(actor.userId(), page);
    }

    @GetMapping("/appeals/mine")
    public List<AppealResponse> myAppeals(@AuthenticationPrincipal AuthPrincipal actor,
                                         @RequestParam(required = false) UUID postId,
                                         @RequestParam(defaultValue = "0") int page) {
        return query.myAppeals(actor.userId(), postId, page);
    }

    @GetMapping("/appeals/{id}")
    @Transactional(readOnly = true)
    public AppealResponse appealDetail(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id) {
        return query.appeal(appeals.findById(id).orElseThrow(ModerationQueryService::missing), actor.userId());
    }

    @PostMapping("/appeals/{id}/resolve")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public AppealResponse resolveAppeal(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id,
                                         @Valid @RequestBody AppealDecisionRequest request) {
        return service.resolveAppeal(actor.userId(), id, request);
    }

    @PostMapping("/media/start")
    public MediaUploadResponse upload(@AuthenticationPrincipal AuthPrincipal actor, @Valid @RequestBody EvidenceUploadRequest request) {
        return media.startImage(actor.userId(), request.mimeType(), "appeals", 5 * 1024 * 1024);
    }

    @PostMapping("/media/{id}/finalize")
    @Transactional
    public PostMediaResponse finalizeUpload(@AuthenticationPrincipal AuthPrincipal actor, @PathVariable UUID id) throws IOException {
        var asset = media.finalizeImage(actor.userId(), id, "appeals");
        asset.releaseReference();
        return new PostMediaResponse(asset.getId(), asset.getType(), media.publicUrl(asset.getObjectKey()),
                asset.getMimeType(), asset.getSizeBytes());
    }
}
