package com.n4marco.aoraforumbackend.modules.content.controller;

import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.integration.media.dto.MediaUploadResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostFeatureRequest;
import com.n4marco.aoraforumbackend.modules.content.dto.PostLimitsResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostMediaResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostMutationRequest;
import com.n4marco.aoraforumbackend.modules.content.dto.PostPageResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostRetentionHoldRequest;
import com.n4marco.aoraforumbackend.modules.content.dto.PostReviewRequest;
import com.n4marco.aoraforumbackend.modules.content.dto.PostRevisionResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostSummaryResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostUploadRequest;
import com.n4marco.aoraforumbackend.modules.content.dto.PostWriteRequest;
import com.n4marco.aoraforumbackend.modules.content.service.PostMediaService;
import com.n4marco.aoraforumbackend.modules.content.service.PostQueryService;
import com.n4marco.aoraforumbackend.modules.content.service.PostService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/posts")
@RequiredArgsConstructor
public class PostController {

    private final PostService service;
    private final PostQueryService query;
    private final PostMediaService media;

    @GetMapping
    public PostPageResponse list(
            @RequestParam(required = false) UUID categoryId,
            @RequestParam(required = false) String cursor,
            @RequestParam(name = "query", required = false) String search,
            @RequestParam(required = false) List<UUID> tagIds,
            @RequestParam(defaultValue = "latest") String sort,
            @RequestParam(required = false) Instant from
    ) {
        return query.list(null, false, categoryId, cursor, search, tagIds, sort, from, false);
    }

    @GetMapping("/featured")
    public List<PostSummaryResponse> featured(@RequestParam(required = false) UUID categoryId) {
        return query.featured(categoryId);
    }

    @PostMapping("/{id}/feature")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public PostResponse feature(
            @PathVariable UUID id,
            @Valid @RequestBody PostFeatureRequest request,
            @AuthenticationPrincipal AuthPrincipal actor
    ) {
        return service.feature(id, actor.userId(), request);
    }

    @GetMapping("/{id}")
    public PostResponse detail(@PathVariable UUID id, @AuthenticationPrincipal AuthPrincipal actor) {
        return query.get(id, actor == null ? null : actor.userId());
    }

    @GetMapping("/{id}/revisions")
    public List<PostRevisionResponse> history(
            @PathVariable UUID id,
            @RequestParam(defaultValue = "false") boolean approvedOnly,
            @AuthenticationPrincipal AuthPrincipal actor
    ) {
        return query.history(id, actor == null ? null : actor.userId(), approvedOnly);
    }

    @GetMapping("/{id}/revisions/{revisionId}")
    public PostRevisionResponse revision(@PathVariable UUID id, @PathVariable UUID revisionId,
                                         @AuthenticationPrincipal AuthPrincipal actor) {
        return query.revision(id, revisionId, actor == null ? null : actor.userId());
    }

    @GetMapping("/mine")
    @PreAuthorize("isAuthenticated()")
    public PostPageResponse mine(
            @RequestParam(required = false) String cursor,
            @RequestParam(defaultValue = "false") boolean publishedOnly,
            @AuthenticationPrincipal AuthPrincipal actor
    ) {
        return query.list(actor.userId(), true, null, cursor, null, null, "latest", null, publishedOnly);
    }

    @GetMapping("/review-queue")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public PostPageResponse queue(
            @RequestParam(defaultValue = "0") int page,
            @AuthenticationPrincipal AuthPrincipal actor
    ) {
        return query.queue(actor.userId(), page);
    }

    @PutMapping("/{id}/draft")
    @PreAuthorize("isAuthenticated()")
    public PostResponse draft(
            @PathVariable UUID id,
            @Valid @RequestBody PostWriteRequest request,
            @AuthenticationPrincipal AuthPrincipal actor
    ) {
        return service.write(id, actor.userId(), request, false);
    }

    @PostMapping("/{id}/submit")
    @PreAuthorize("isAuthenticated()")
    public PostResponse submit(
            @PathVariable UUID id,
            @Valid @RequestBody PostWriteRequest request,
            @AuthenticationPrincipal AuthPrincipal actor
    ) {
        return service.write(id, actor.userId(), request, true);
    }

    @PostMapping("/{id}/review")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public PostResponse review(
            @PathVariable UUID id,
            @Valid @RequestBody PostReviewRequest request,
            @AuthenticationPrincipal AuthPrincipal actor
    ) {
        return service.review(id, actor.userId(), request);
    }

    @PostMapping("/{id}/lock")
    @PreAuthorize("isAuthenticated()")
    public PostResponse lock(
            @PathVariable UUID id,
            @Valid @RequestBody PostMutationRequest request,
            @AuthenticationPrincipal AuthPrincipal actor
    ) {
        return service.mutate(id, actor.userId(), request, "LOCK");
    }

    @PostMapping("/{id}/unlock")
    @PreAuthorize("isAuthenticated()")
    public PostResponse unlock(
            @PathVariable UUID id,
            @Valid @RequestBody PostMutationRequest request,
            @AuthenticationPrincipal AuthPrincipal actor
    ) {
        return service.mutate(id, actor.userId(), request, "UNLOCK");
    }

    @PostMapping("/{id}/delete")
    @PreAuthorize("isAuthenticated()")
    public PostResponse delete(
            @PathVariable UUID id,
            @Valid @RequestBody PostMutationRequest request,
            @AuthenticationPrincipal AuthPrincipal actor
    ) {
        return service.mutate(id, actor.userId(), request, "DELETE");
    }

    @PostMapping("/{id}/restore")
    @PreAuthorize("isAuthenticated()")
    public PostResponse restore(@PathVariable UUID id, @Valid @RequestBody PostMutationRequest request,
                                @AuthenticationPrincipal AuthPrincipal actor) {
        return service.mutate(id, actor.userId(), request, "RESTORE");
    }

    @PostMapping("/{id}/holds")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public PostResponse hold(@PathVariable UUID id, @Valid @RequestBody PostRetentionHoldRequest request,
                             @AuthenticationPrincipal AuthPrincipal actor) {
        return service.hold(id, actor.userId(), request);
    }

    @PostMapping("/{id}/holds/{holdId}/release")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public PostResponse releaseHold(@PathVariable UUID id, @PathVariable UUID holdId,
                                    @AuthenticationPrincipal AuthPrincipal actor) {
        return service.releaseHold(id, holdId, actor.userId());
    }

    @GetMapping("/media/limits")
    @PreAuthorize("isAuthenticated()")
    public PostLimitsResponse limits() {
        return media.limits();
    }

    @PostMapping("/media/start")
    @PreAuthorize("isAuthenticated()")
    public MediaUploadResponse upload(
            @Valid @RequestBody PostUploadRequest request,
            @AuthenticationPrincipal AuthPrincipal actor
    ) {
        return media.start(actor.userId(), request.mimeType(), request.categoryId(), request.requestId());
    }

    @PostMapping("/media/{id}/finalize")
    @PreAuthorize("isAuthenticated()")
    public PostMediaResponse finalizeUpload(
            @PathVariable UUID id,
            @AuthenticationPrincipal AuthPrincipal actor
    ) throws IOException {
        return media.finalizeUpload(actor.userId(), id);
    }
}
