package com.n4marco.aoraforumbackend.modules.content.controller;

import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.modules.content.dto.PostLimitsResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostMediaResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostPageResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostReviewClaimRequest;
import com.n4marco.aoraforumbackend.modules.content.dto.PostReviewRequest;
import com.n4marco.aoraforumbackend.modules.content.dto.PostRevisionResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostWriteRequest;
import com.n4marco.aoraforumbackend.modules.content.service.PostMediaService;
import com.n4marco.aoraforumbackend.modules.content.service.PostQueryService;
import com.n4marco.aoraforumbackend.modules.content.service.PostService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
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
import org.springframework.web.multipart.MultipartFile;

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

    // Đọc feed công khai.
    @GetMapping
    public PostPageResponse list(@RequestParam(required = false) UUID categoryId,
                                 @RequestParam(required = false) String cursor,
                                 @RequestParam(name = "query", required = false) String search,
                                 @RequestParam(required = false) List<UUID> tagIds,
                                 @RequestParam(required = false) Instant from) {
        return query.list(categoryId, cursor, search, tagIds, from);
    }

    // Đọc bài và bản được phép xem.
    @GetMapping("/{id}")
    public PostResponse detail(@PathVariable UUID id, @AuthenticationPrincipal AuthPrincipal actor) {
        return query.get(id, actor == null ? null : actor.userId());
    }

    // Xem lịch sử công khai.
    @GetMapping("/{id}/revisions")
    public List<PostRevisionResponse> history(@PathVariable UUID id) {
        return query.history(id);
    }

    // Xem một bản đã công khai.
    @GetMapping("/{id}/revisions/{revisionId}")
    public PostRevisionResponse revision(@PathVariable UUID id, @PathVariable UUID revisionId) {
        return query.revision(id, revisionId);
    }

    // Xem bài của mình.
    @GetMapping("/mine")
    public PostPageResponse mine(@RequestParam(required = false) String cursor,
                                 @RequestParam(defaultValue = "false") boolean publishedOnly,
                                 @AuthenticationPrincipal AuthPrincipal actor) {
        return query.mine(actor.userId(), cursor, publishedOnly);
    }

    // Xem hàng chờ duyệt.
    @GetMapping("/review-queue")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public PostPageResponse queue(@RequestParam(defaultValue = "0") int page,
                                  @AuthenticationPrincipal AuthPrincipal actor) {
        return query.queue(actor.userId(), page);
    }

    // Lưu bản nháp.
    @PutMapping("/{id}/draft")
    public PostResponse draft(@PathVariable UUID id, @Valid @RequestBody PostWriteRequest request,
                              @AuthenticationPrincipal AuthPrincipal actor) {
        return service.write(id, actor.userId(), request, false);
    }

    // Gửi bản soạn vào hàng chờ.
    @PostMapping("/{id}/submit")
    public PostResponse submit(@PathVariable UUID id, @Valid @RequestBody PostWriteRequest request,
                               @AuthenticationPrincipal AuthPrincipal actor) {
        return service.write(id, actor.userId(), request, true);
    }

    // Nhận duyệt phiên bản.
    @PostMapping("/{id}/claim")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public PostResponse claim(@PathVariable UUID id, @Valid @RequestBody PostReviewClaimRequest request,
                              @AuthenticationPrincipal AuthPrincipal actor) {
        return service.claim(id, actor.userId(), request, false);
    }

    // Nhả phiên bản đang nhận.
    @PostMapping("/{id}/release-claim")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public PostResponse releaseClaim(@PathVariable UUID id, @Valid @RequestBody PostReviewClaimRequest request,
                                     @AuthenticationPrincipal AuthPrincipal actor) {
        return service.claim(id, actor.userId(), request, true);
    }

    // Chấp nhận hoặc từ chối bản chờ.
    @PostMapping("/{id}/review")
    @PreAuthorize("hasAnyRole('ADMIN', 'MODERATOR')")
    public PostResponse review(@PathVariable UUID id, @Valid @RequestBody PostReviewRequest request,
                               @AuthenticationPrincipal AuthPrincipal actor) {
        return service.review(id, actor.userId(), request);
    }

    // Trả giới hạn media.
    @GetMapping("/media/limits")
    public PostLimitsResponse limits() {
        return media.limits();
    }

    // Nhận file và lưu lên R2.
    @PostMapping(value = "/media", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public PostMediaResponse upload(@RequestParam UUID categoryId, @RequestParam MultipartFile file,
                                    @AuthenticationPrincipal AuthPrincipal actor) throws IOException {
        return media.upload(actor.userId(), categoryId, file);
    }
}
