package com.n4marco.aoraforumbackend.modules.content.service;

import com.n4marco.aoraforumbackend.core.entity.AuditLog;
import com.n4marco.aoraforumbackend.core.entity.OutboxEvent;
import com.n4marco.aoraforumbackend.core.repository.AuditLogRepository;
import com.n4marco.aoraforumbackend.core.repository.OutboxEventRepository;
import com.n4marco.aoraforumbackend.core.repository.SystemConfigRepository;
import com.n4marco.aoraforumbackend.integration.media.entity.MediaAsset;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.content.dto.PostFeatureRequest;
import com.n4marco.aoraforumbackend.modules.content.dto.PostMutationRequest;
import com.n4marco.aoraforumbackend.modules.content.dto.PostResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostRetentionHoldRequest;
import com.n4marco.aoraforumbackend.modules.content.dto.PostReviewRequest;
import com.n4marco.aoraforumbackend.modules.content.dto.PostWriteRequest;
import com.n4marco.aoraforumbackend.modules.content.entity.ContentItem;
import com.n4marco.aoraforumbackend.modules.content.entity.ContentReview;
import com.n4marco.aoraforumbackend.modules.content.entity.FeaturedPost;
import com.n4marco.aoraforumbackend.modules.content.entity.Post;
import com.n4marco.aoraforumbackend.modules.content.entity.PostOperation;
import com.n4marco.aoraforumbackend.modules.content.entity.PostRetentionHold;
import com.n4marco.aoraforumbackend.modules.content.entity.PostRevision;
import com.n4marco.aoraforumbackend.modules.content.repository.ContentItemRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.ContentReviewRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.FeaturedPostRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.PostOperationRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRetentionHoldRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRevisionRepository;
import com.n4marco.aoraforumbackend.modules.reputation.entity.LevelPolicy;
import com.n4marco.aoraforumbackend.modules.reputation.service.FeaturedReputationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PostService {

    private final PostRepository posts;
    private final ContentItemRepository contents;
    private final PostRevisionRepository revisions;
    private final ContentReviewRepository reviews;
    private final PostOperationRepository operations;
    private final AuditLogRepository audits;
    private final OutboxEventRepository outbox;
    private final PostQueryService query;
    private final PostValidationService validation;
    private final PostMediaService media;
    private final PostQuotaService quota;
    private final PostAccessService access;
    private final ObjectMapper mapper;
    private final FeaturedPostRepository featured;
    private final SystemConfigRepository configs;
    private final FeaturedReputationService reputation;
    private final PostRetentionHoldRepository holds;

    @Transactional
    public PostResponse write(UUID id, UUID actor, PostWriteRequest request, boolean submit) {
        String action = submit ? "SUBMIT" : "DRAFT";
        String hash = hash(request);
        if (replayed(request.requestId(), actor, id, action, hash)) {
            return query.get(id, actor);
        }

        access.assertPosting(actor, request.categoryId());
        validation.validate(request, submit);
        validation.tags(request.categoryId(), request.tagIds());
        List<MediaAsset> attachments = media.validate(request.body(), actor);

        Post post = posts.findById(id).orElse(null);
        if (post == null) {
            if (request.baseVersion() != 0) {
                throw conflict();
            }

            ContentItem content = contents.saveAndFlush(ContentItem.create(id, actor));
            post = posts.saveAndFlush(Post.create(content, request.categoryId()));
        } else {
            assertOwner(post, actor);
            checkVersion(post, request.baseVersion());
            if (post.getPublishedRevisionId() != null) {
                access.assertPosting(actor, post.getCategoryId());
            }

            if (Set.of("DELETED", "LOCKED").contains(post.getStatus())) {
                throw new AuthException(HttpStatus.CONFLICT, "ERR_POST_STATE", "Bài đã bị xóa hoặc khóa.");
            }
        }

        Map<String, Object> before = snapshot(post);
        PostRevision revision = post.getPendingRevisionId() == null
                ? null
                : revisions.findById(post.getPendingRevisionId()).orElseThrow();
        if (revision != null && revision.getStatus().equals("REVIEWING")) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_POST_STATE",
                    "Bài viết đang chờ duyệt, không thể chỉnh sửa đến khi có kết quả.");
        }

        if (revision == null || !revision.getStatus().equals("DRAFT")) {
            revision = PostRevision.create(post, actor, revisions.lastNumber(id) + 1);
        }

        revision.update(request);
        revision = revisions.saveAndFlush(revision);
        media.replace(revision.getId(), attachments);
        post.edit(revision.getId(), request.categoryId(), request.spoiler());

        if (submit) {
            LevelPolicy level = access.level(actor);
            if (post.getFirstSubmittedAt() == null) {
                quota.reserve(actor, level.getPostLimit());
            }

            revision.submit(level.getLevel(), level.getQueuePriority());
            post.submit();
            if (post.getPublishedRevisionId() == null && level.isDirectPublish()) {
                publish(post, revision);
                emit(post, "POST_PUBLISHED");
            } else {
                reviews.save(ContentReview.pending(revision.getId()));
                emit(post, "POST_SUBMITTED");
            }
        }

        post.touch();
        posts.flush();
        operations.save(PostOperation.create(request.requestId(), actor, id, action, hash));
        audit(actor, "post:" + action.toLowerCase(), post, before);
        return query.get(id, actor);
    }

    @Transactional
    public PostResponse review(UUID id, UUID actor, PostReviewRequest request) {
        String hash = hash(request);
        if (replayed(request.requestId(), actor, id, "REVIEW", hash)) {
            return query.get(id, actor);
        }

        Post post = query.require(id);
        checkVersion(post, request.baseVersion());
        access.assertReviewer(actor, post.getCategoryId());

        PostRevision revision = revisions.findById(request.revisionId()).orElseThrow();
        access.assertReviewer(actor, revision.getCategoryId());
        if (!Objects.equals(post.getPendingRevisionId(), revision.getId())
                || !revision.getStatus().equals("REVIEWING")
                || Set.of("DELETED", "LOCKED").contains(post.getStatus())) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_POST_STATE", "Revision không còn trong hàng chờ.");
        }

        if (!request.approve() && (request.reason() == null || request.reason().isBlank())) {
            throw new AuthException(HttpStatus.BAD_REQUEST, "ERR_POST_VALIDATION", "Nhập lý do từ chối.");
        }

        Map<String, Object> before = snapshot(post);
        List<ContentReview> open = reviews.findByRevisionIdAndStatusIn(
                revision.getId(), List.of("PENDING", "CLAIMED"));
        if (open.size() != 1) {
            throw conflict();
        }

        open.get(0).decide(actor, request.approve(), request.reason());
        if (request.approve()) {
            validation.tags(revision.getCategoryId(), revision.getTagIds());
            media.validate(revision.getBody(), revision.getEditorId());
            publish(post, revision);
        } else {
            revision.reject();
            post.reject();
        }

        post.touch();
        posts.flush();
        operations.save(PostOperation.create(request.requestId(), actor, id, "REVIEW", hash));
        audit(actor, request.approve() ? "post:approve" : "post:reject", post, before);
        emit(post, request.approve() ? "POST_PUBLISHED" : "POST_REJECTED");
        return query.get(id, actor);
    }

    @Transactional
    public PostResponse mutate(UUID id, UUID actor, PostMutationRequest request, String action) {
        String hash = hash(request);
        if (replayed(request.requestId(), actor, id, action, hash)) {
            return query.get(id, actor);
        }

        Post post = query.require(id);
        checkVersion(post, request.baseVersion());
        boolean owner = Objects.equals(post.getContent().getAuthorId(), actor);
        boolean reviewer = access.canReview(actor, post.getCategoryId());
        if (!owner && !reviewer) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_POST_OWNER", "Không có quyền sửa bài này.");
        }

        if (!owner && post.getStatus().equals("DRAFT") && post.getPublishedRevisionId() == null) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_POST_OWNER", "Bản nháp chỉ dành cho tác giả.");
        }

        if (action.equals("DELETE") && post.getStatus().equals("DELETED")) {
            operations.save(PostOperation.create(request.requestId(), actor, id, action, hash));
            return query.get(id, actor);
        }

        Map<String, Object> before = snapshot(post);
        switch (action) {
            case "RESTORE" -> {
                if (!reviewer && !Objects.equals(post.getDeletedBy(), actor)) {
                    throw new AuthException(HttpStatus.FORBIDDEN, "ERR_POST_OWNER",
                            "Bài bị người kiểm duyệt gỡ cần được xem xét trước khi khôi phục.");
                }
                if (!post.getStatus().equals("DELETED") || post.getContent().getDeletedAt() == null
                        || !post.getContent().getDeletedAt().isAfter(Instant.now().minus(Duration.ofDays(30)))) {
                    throw new AuthException(HttpStatus.CONFLICT, "ERR_POST_STATE", "Bài viết đã hết thời hạn khôi phục.");
                }
                post.restore();
            }
            case "DELETE" -> {
                if (post.getPendingRevisionId() != null) {
                    PostRevision pending = revisions.findById(post.getPendingRevisionId()).orElseThrow();
                    if (pending.getStatus().equals("REVIEWING")) {
                        throw new AuthException(HttpStatus.CONFLICT, "ERR_POST_STATE",
                                "Bài viết đang chờ duyệt, không thể xóa đến khi có kết quả.");
                    }
                }

                revokeFeatured(post, null, "featured-delete:" + request.requestId());
                post.delete(actor);
            }
            case "LOCK" -> {
                if (!post.getStatus().equals("PUBLISHED")) {
                    throw conflict();
                }

                String source = "AUTHOR";
                if (!owner) {
                    source = access.isAdmin(actor) ? "ADMIN" : "MODERATOR";
                }

                revokeFeatured(post, null, "featured-lock:" + request.requestId());
                post.lock(actor, source);
            }
            case "UNLOCK" -> {
                if (!post.getStatus().equals("LOCKED")
                        || (!reviewer && !"AUTHOR".equals(post.getLockSource()))) {
                    throw conflict();
                }

                post.unlock();
            }
            default -> throw new IllegalArgumentException("Hành động không hợp lệ.");
        }

        post.touch();
        posts.flush();
        operations.save(PostOperation.create(request.requestId(), actor, id, action, hash));
        audit(actor, "post:" + action.toLowerCase(), post, before);
        emit(post, switch (action) {
            case "LOCK" -> "POST_LOCKED";
            case "UNLOCK" -> "POST_UNLOCKED";
            case "RESTORE" -> "POST_RESTORED";
            default -> "POST_DELETED";
        });
        return query.get(id, actor);
    }

    @Transactional
    public PostResponse feature(UUID id, UUID actor, PostFeatureRequest request) {
        String hash = hash(request);
        if (replayed(request.requestId(), actor, id, "FEATURE", hash)) {
            return query.get(id, actor);
        }

        Post post = query.require(id);
        checkVersion(post, request.baseVersion());
        access.assertReviewer(actor, post.getCategoryId());
        if (!post.getStatus().equals("PUBLISHED")) {
            throw conflict();
        }

        if (request.route().equals("home") && !access.isAdmin(actor)) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_POST_SCOPE", "Chỉ Admin được ghim trên trang chủ.");
        }

        String route = request.route().equals("home") ? "home" : "category:" + post.getCategoryId();
        List<FeaturedPost> existing = featured.findByRouteKeyAndRevokedAtIsNullOrderByPositionAsc(route);
        boolean already = existing.stream().anyMatch(item -> item.getPostId().equals(id));
        if (request.featured() && !already) {
            Number configuredMaximum = (Number) configs.findById("featured.max_per_route")
                    .orElseThrow().getValue().get("value");
            int maximum = configuredMaximum.intValue();
            Set<Integer> positions = new HashSet<>();
            existing.forEach(item -> positions.add(item.getPosition()));

            int position = 0;
            while (position < maximum && positions.contains(position)) {
                position++;
            }

            if (position >= maximum) {
                FeaturedPost oldest = existing.stream()
                        .filter(item -> item.getPosition() < maximum)
                        .min(Comparator.comparing(FeaturedPost::getFeaturedAt)
                                .thenComparing(FeaturedPost::getId))
                        .orElseThrow();
                position = oldest.getPosition();
                Post previous = query.require(oldest.getPostId());
                revokeFeatured(previous, route, "featured-replace:" + request.requestId());
                featured.flush();
                audit(actor, "post:unfeature-replaced", previous, snapshot(previous));
            }

            boolean first = featured.findByPostIdAndRevokedAtIsNull(id).isEmpty();
            featured.saveAndFlush(FeaturedPost.create(id, actor, route, position));
            if (first) {
                reputation.change(post.getContent().getAuthorId(), id, true, "featured:" + request.requestId());
            }
        } else if (!request.featured() && already) {
            revokeFeatured(post, route, "featured:" + request.requestId());
        }

        post.touch();
        posts.flush();
        operations.save(PostOperation.create(request.requestId(), actor, id, "FEATURE", hash));
        audits.save(AuditLog.create(actor, "post:feature", "POST", id, null,
                Map.of("route", route, "featured", request.featured(), "version", post.getVersion())));
        return query.get(id, actor);
    }

    @Transactional
    public PostResponse hold(UUID id, UUID actor, PostRetentionHoldRequest request) {
        Post post = query.require(id);
        access.assertReviewer(actor, post.getCategoryId());
        Optional<PostRetentionHold> previous = holds.findById(request.id());
        if (previous.isPresent()) {
            PostRetentionHold hold = previous.get();
            if (!hold.getPostId().equals(id) || !hold.getReason().equals(request.reason().trim())
                    || !Objects.equals(hold.getExpiresAt(), request.expiresAt())) {
                throw conflict();
            }
            return query.get(id, actor);
        }
        checkVersion(post, request.baseVersion());
        if (request.expiresAt() != null && !request.expiresAt().isAfter(Instant.now())) {
            throw new AuthException(HttpStatus.BAD_REQUEST, "ERR_POST_VALIDATION", "Thời hạn bảo toàn phải ở tương lai.");
        }
        holds.save(PostRetentionHold.create(request.id(), id, request.reason(), request.expiresAt()));
        post.touch();
        posts.flush();
        audit(actor, "post:hold", post, Map.of("reason", request.reason()));
        return query.get(id, actor);
    }

    @Transactional
    public PostResponse releaseHold(UUID id, UUID holdId, UUID actor) {
        Post post = query.require(id);
        access.assertReviewer(actor, post.getCategoryId());
        PostRetentionHold hold = holds.findById(holdId).filter(value -> value.getPostId().equals(id)).orElseThrow();
        hold.release();
        post.touch();
        posts.flush();
        audit(actor, "post:release-hold", post, Map.of("holdId", holdId));
        return query.get(id, actor);
    }

    private void publish(Post post, PostRevision revision) {
        if (!post.getCategoryId().equals(revision.getCategoryId())) {
            revokeFeatured(post, "category:" + post.getCategoryId(), "featured-move:" + revision.getId());
        }

        revision.approve();
        post.publish(revision);
        post.replaceTags(validation.tags(revision.getCategoryId(), revision.getTagIds()));
    }

    private void revokeFeatured(Post post, String route, String key) {
        List<FeaturedPost> existing = featured.findByPostIdAndRevokedAtIsNull(post.getId());
        boolean changed = false;
        boolean remaining = false;
        for (FeaturedPost item : existing) {
            if (route == null || item.getRouteKey().equals(route)) {
                item.revoke();
                changed = true;
            } else {
                remaining = true;
            }
        }

        if (changed && !remaining) {
            reputation.change(post.getContent().getAuthorId(), post.getId(), false, key);
        }
    }

    private void assertOwner(Post post, UUID actor) {
        if (!Objects.equals(post.getContent().getAuthorId(), actor)) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_POST_OWNER", "Chỉ tác giả được chỉnh sửa bài.");
        }
    }

    private void checkVersion(Post post, long expected) {
        if (post.getVersion() != expected) {
            throw conflict();
        }
    }

    private AuthException conflict() {
        return new AuthException(HttpStatus.CONFLICT, "ERR_POST_VERSION",
                "Bài đã thay đổi. Giữ bản đang soạn và tải bản server trước khi tiếp tục.");
    }

    private boolean replayed(UUID requestId, UUID actor, UUID postId, String action, String hash) {
        Optional<PostOperation> previous = operations.findById(requestId);
        if (previous.isEmpty()) {
            return false;
        }

        PostOperation operation = previous.get();
        if (!operation.getUserId().equals(actor)
                || !operation.getPostId().equals(postId)
                || !operation.getAction().equals(action)
                || !operation.getPayloadHash().equals(hash)) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_POST_REQUEST", "Mã yêu cầu đã dùng cho dữ liệu khác.");
        }
        return true;
    }

    private String hash(Object request) {
        try {
            byte[] payload = mapper.writeValueAsBytes(request);
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(payload);
            return HexFormat.of().formatHex(digest);
        } catch (Exception exception) {
            throw new IllegalStateException(exception);
        }
    }

    private Map<String, Object> snapshot(Post post) {
        Map<String, Object> value = new LinkedHashMap<>();
        value.put("status", post.getStatus());
        value.put("version", post.getVersion());
        value.put("publishedRevisionId", post.getPublishedRevisionId());
        value.put("pendingRevisionId", post.getPendingRevisionId());
        return value;
    }

    private void audit(UUID actor, String action, Post post, Map<String, Object> before) {
        audits.save(AuditLog.create(actor, action, "POST", post.getId(), before, snapshot(post)));
    }

    private void emit(Post post, String event) {
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("postId", post.getId());
        payload.put("authorId", post.getContent().getAuthorId());
        UUID revisionId = post.getPendingRevisionId() == null
                ? post.getPublishedRevisionId()
                : post.getPendingRevisionId();
        payload.put("revisionId", revisionId);
        payload.put("approved", event.equals("POST_PUBLISHED"));
        if (revisionId != null) {
            PostRevision revision = revisions.findById(revisionId).orElseThrow();
            payload.put("title", revision.getTitle());
            String reason = reviews.findByRevisionIdOrderByDecidedAtDesc(revisionId).stream()
                    .filter(review -> review.getStatus().equals("DECIDED"))
                    .map(review -> review.getReason() == null ? "" : review.getReason())
                    .findFirst().orElse("");
            payload.put("reason", reason);
        }
        outbox.save(OutboxEvent.post(post.getId(), event, payload));
    }
}
