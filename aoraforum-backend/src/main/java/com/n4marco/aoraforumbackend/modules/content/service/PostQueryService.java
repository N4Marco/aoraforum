package com.n4marco.aoraforumbackend.modules.content.service;

import com.n4marco.aoraforumbackend.core.exception.BadRequestException;
import com.n4marco.aoraforumbackend.core.exception.ResourceNotFoundException;
import com.n4marco.aoraforumbackend.modules.profile.dto.ProfileSummaryResponse;
import com.n4marco.aoraforumbackend.modules.profile.service.ProfileService;
import com.n4marco.aoraforumbackend.modules.content.dto.PostAuthorResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostBlock;
import com.n4marco.aoraforumbackend.modules.content.dto.PostBody;
import com.n4marco.aoraforumbackend.modules.content.dto.PostMediaResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostPageResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostReviewClaimResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostRevisionResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostSummaryResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostThumbnailResponse;
import com.n4marco.aoraforumbackend.modules.content.entity.Post;
import com.n4marco.aoraforumbackend.modules.content.entity.PostRevision;
import com.n4marco.aoraforumbackend.modules.content.entity.PostStatus;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRevisionRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.CategoryRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.TagRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class PostQueryService {

    private final PostRepository posts;
    private final PostRevisionRepository revisions;
    private final CategoryRepository categories;
    private final TagRepository tags;
    private final ProfileService profiles;
    private final PostMediaService media;
    private final PostAccessService access;

    // Tìm bài theo ID.
    public Post require(UUID id) {
        return posts.findById(id).orElseThrow(() -> new ResourceNotFoundException("post", id.toString()));
    }

    // Đọc bản public và dữ liệu riêng theo quyền.
    public PostResponse get(UUID id, UUID actor) {
        Post post = require(id);
        PostRevision published = findRevision(post.getPublishedRevisionId());
        PostRevision pending = findRevision(post.getPendingRevisionId());
        boolean owner = post.getAuthorId().equals(actor);
        boolean admin = access.isAdmin(actor);
        boolean scoped = pending != null && pending.getStatus() != PostStatus.DRAFT
                && canReadReview(actor, published, pending);
        boolean pendingVisible = owner || admin || scoped;
        if (published == null && !pendingVisible) {
            throw new ResourceNotFoundException("post", id.toString());
        }

        PostRevision shown = published == null ? pending : published;
        PostRevision reviewed = pendingVisible && pending != null ? pending : published;
        boolean staff = reviewed != null && canReadReview(actor, published, reviewed);
        Map<UUID, ProfileSummaryResponse> authors = authors(List.of(post));
        PostReviewClaimResponse claim = owner || admin || staff
                ? reviewInfo(post, reviewed, actor, staff, admin, authors) : null;
        boolean canReview = claim != null && reviewed.getStatus() == PostStatus.REVIEWING
                && claim.canRelease();
        boolean canEdit = owner && (pending == null || pending.getStatus() != PostStatus.REVIEWING);
        boolean hasHistory = published != null && revisions.existsByPostIdAndStatusAndIdNot(
                id, PostStatus.PUBLISHED, published.getId());

        return new PostResponse(id, post.getVersion(), shown.getStatus().name(), shown.getCategoryId(),
                categoryName(shown), shown.isSpoiler(), post.getCreatedAt(),
                published == null ? null : published.getReviewedAt(),
                owner || admin || scoped ? post.getUpdatedAt() : published.getReviewedAt(),
                author(post.getAuthorId(), authors), canEdit, hasHistory, canReview,
                published == null ? null : response(published),
                pendingVisible && pending != null ? response(pending) : null,
                revisionTags(shown), claim);
    }

    // Liệt kê các bản public trước đây.
    public List<PostRevisionResponse> history(UUID id) {
        UUID current = require(id).getPublishedRevisionId();
        if (current == null) {
            throw new ResourceNotFoundException("post", id.toString());
        }
        return revisions.findByPostIdAndStatusAndIdNotOrderByReviewedAtDescIdDesc(id, PostStatus.PUBLISHED, current)
                .stream().map(this::response).toList();
    }

    // Đọc một phiên bản từng công khai.
    public PostRevisionResponse revision(UUID id, UUID revisionId) {
        if (require(id).getPublishedRevisionId() == null) {
            throw new ResourceNotFoundException("post", id.toString());
        }
        return revisions.findById(revisionId)
                .filter(item -> item.getPostId().equals(id) && item.getStatus() == PostStatus.PUBLISHED)
                .map(this::response)
                .orElseThrow(() -> new ResourceNotFoundException("revision", revisionId.toString()));
    }

    // Lọc và phân trang bài công khai.
    public PostPageResponse list(UUID categoryId, String cursor, String search, List<UUID> tagIds, Instant from) {
        int page = pageNumber(cursor);
        String title = search == null ? "" : search.strip().toLowerCase(Locale.ROOT);
        title = "%" + title.replace("!", "!!").replace("%", "!%").replace("_", "!_") + "%";
        String tagList = tagIds == null ? "" : tagIds.stream().map(UUID::toString).collect(Collectors.joining(","));
        Slice<Post> result = posts.published(categoryId, from, title, tagList, PageRequest.of(page, 15));
        Map<UUID, ProfileSummaryResponse> authors = authors(result.getContent());
        return new PostPageResponse(result.stream()
                .map(post -> summary(post, findRevision(post.getPublishedRevisionId()), null, false, authors)).toList(),
                next(result));
    }

    public PostPageResponse publishedByAuthor(UUID authorId, String cursor) {
        Slice<Post> result = posts.publishedByAuthor(authorId, PageRequest.of(pageNumber(cursor), 15));
        Map<UUID, ProfileSummaryResponse> authors = authors(result.getContent());
        return new PostPageResponse(result.stream()
                .map(post -> summary(post, findRevision(post.getPublishedRevisionId()), null, false, authors)).toList(),
                next(result));
    }

    // Liệt kê bài và nháp của tác giả.
    public PostPageResponse mine(UUID actor, String cursor, boolean publishedOnly) {
        Slice<Post> result = posts.mine(actor, publishedOnly, PageRequest.of(pageNumber(cursor), 15));
        Map<UUID, ProfileSummaryResponse> authors = authors(result.getContent());
        return new PostPageResponse(result.stream().map(post -> {
            PostRevision pending = findRevision(post.getPendingRevisionId());
            PostRevision published = findRevision(post.getPublishedRevisionId());
            PostRevision shown = publishedOnly || pending == null ? published : pending;
            return summary(post, shown, null, true, authors);
        }).toList(), next(result));
    }

    // Đọc hàng chờ theo scope.
    public PostPageResponse queue(UUID actor, int page) {
        Set<UUID> allowed = access.reviewCategories(actor);
        if (allowed.isEmpty()) {
            return new PostPageResponse(List.of(), null);
        }
        boolean admin = access.isAdmin(actor);
        Slice<Post> result = posts.queue(allowed, PageRequest.of(Math.max(0, page), 10));
        Map<UUID, ProfileSummaryResponse> authors = authors(result.getContent());
        return new PostPageResponse(result.stream().map(post -> {
            PostRevision pending = findRevision(post.getPendingRevisionId());
            return summary(post, pending, reviewInfo(post, pending, actor, true, admin, authors), true, authors);
        }).toList(), next(result));
    }

    // Đọc bản được con trỏ tham chiếu.
    public PostRevision findRevision(UUID revisionId) {
        return revisionId == null ? null : revisions.findById(revisionId).orElseThrow();
    }

    // Kiểm quyền xem quyết định.
    private boolean canReadReview(UUID actor, PostRevision published, PostRevision revision) {
        return access.canReview(actor, revision.getCategoryId())
                && (published == null || access.canReview(actor, published.getCategoryId()));
    }

    // Dựng thông tin duyệt riêng.
    private PostReviewClaimResponse reviewInfo(Post post, PostRevision revision, UUID actor,
                                              boolean scoped, boolean admin, Map<UUID, ProfileSummaryResponse> authors) {
        if (revision == null || revision.getStatus() == PostStatus.DRAFT) {
            return null;
        }
        UUID reviewer = revision.getReviewerId();
        boolean reviewing = revision.getStatus() == PostStatus.REVIEWING;
        boolean eligible = reviewing && scoped && (admin || !post.getAuthorId().equals(actor));
        boolean mine = reviewer != null && reviewer.equals(actor);
        String status = reviewing ? (reviewer == null ? "PENDING" : "CLAIMED") : "DECIDED";
        return new PostReviewClaimResponse(status, reviewer == null ? null : author(reviewer, authors),
                eligible && !mine && (reviewer == null || admin), eligible && mine, revision.getRejectionReason());
    }

    // Dựng thẻ bài từ phiên bản được chọn.
    private PostSummaryResponse summary(Post post, PostRevision revision, PostReviewClaimResponse claim,
                                        boolean showWorkingState, Map<UUID, ProfileSummaryResponse> authors) {
        List<PostBlock> blocks = revision.getBody().blocks();
        String text = blocks.stream().map(PostBlock::text).collect(Collectors.joining(" ")).strip();
        String excerpt = text.substring(0, Math.min(180, text.length()));
        List<PostMediaResponse> attachments = media.forBody(revision.getBody());
        PostThumbnailResponse thumbnail = attachments.stream().findFirst()
                .map(file -> new PostThumbnailResponse(file.type(), file.url(), file.mimeType())).orElse(null);
        boolean published = post.getPublishedRevisionId() != null;
        Instant publishedAt = published ? findRevision(post.getPublishedRevisionId()).getReviewedAt() : null;
        return new PostSummaryResponse(post.getId(), published ? "PUBLISHED" : revision.getStatus().name(),
                revision.getTitle(), excerpt, categoryName(revision), revision.isSpoiler(), author(post.getAuthorId(), authors),
                post.getCreatedAt(), publishedAt, showWorkingState ? post.getUpdatedAt() : publishedAt,
                revision.getStatus().name(), thumbnail, attachments.size(),
                new PostBody(blocks.stream().limit(2).toList()), blocks.size() > 2, attachments,
                revision.getSubmittedAt(), published && !revision.getId().equals(post.getPublishedRevisionId()),
                revisionTags(revision), claim);
    }

    // Dựng DTO nội dung cho revision.
    private PostRevisionResponse response(PostRevision revision) {
        return new PostRevisionResponse(revision.getId(), revision.getStatus().name(), revision.getTitle(),
                revision.getBody(), revision.getCategoryId(), categoryName(revision), revision.getTagIds(),
                revision.isSpoiler(), revision.getSubmittedAt(), revision.getReviewedAt(),
                media.forBody(revision.getBody()), revision.getCreatedAt(), revisionTags(revision));
    }

    // Tải chung hồ sơ tác giả/người duyệt cho cả trang.
    private Map<UUID, ProfileSummaryResponse> authors(List<Post> items) {
        List<UUID> ids = items.stream().flatMap(post -> {
            PostRevision pending = findRevision(post.getPendingRevisionId());
            PostRevision published = findRevision(post.getPublishedRevisionId());
            return Stream.of(post.getAuthorId(), pending == null ? null : pending.getReviewerId(),
                    published == null ? null : published.getReviewerId());
        }).filter(Objects::nonNull).distinct().toList();
        return ids.isEmpty() ? Map.of() : profiles.summaries(ids);
    }

    private PostAuthorResponse author(UUID id, Map<UUID, ProfileSummaryResponse> authors) {
        ProfileSummaryResponse profile = authors.get(id);
        if (profile == null) throw new ResourceNotFoundException("profile", id.toString());
        return new PostAuthorResponse(id, profile.displayName(), profile.avatarUrl());
    }

    // Lấy tên chuyên mục của bản này.
    private String categoryName(PostRevision revision) {
        return categories.findById(revision.getCategoryId()).orElseThrow().getName();
    }

    // Lấy thẻ của bản này.
    private List<TagResponse> revisionTags(PostRevision revision) {
        return tags.findAllById(revision.getTagIds()).stream().map(TagResponse::from).toList();
    }

    // Đọc số trang đã gửi từ client.
    private int pageNumber(String cursor) {
        if (cursor == null || cursor.isBlank()) {
            return 0;
        }
        try {
            int page = Integer.parseInt(cursor);
            if (page >= 0 && page <= 100_000) {
                return page;
            }
        } catch (NumberFormatException ignored) {
            // Cursor không hợp lệ.
        }
        throw new BadRequestException("Trang không hợp lệ.");
    }

    // Trả số trang tiếp nếu còn bài.
    private String next(Slice<Post> page) {
        return page.hasNext() ? Integer.toString(page.getNumber() + 1) : null;
    }
}
