package com.n4marco.aoraforumbackend.modules.content.service;

import com.n4marco.aoraforumbackend.core.exceptions.ResourceNotFoundException;
import com.n4marco.aoraforumbackend.core.repository.SystemConfigRepository;
import com.n4marco.aoraforumbackend.integration.media.service.MediaService;
import com.n4marco.aoraforumbackend.modules.content.dto.PostAuthorResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostBlock;
import com.n4marco.aoraforumbackend.modules.content.dto.PostMediaResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostPageResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostRevisionResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostSummaryResponse;
import com.n4marco.aoraforumbackend.modules.content.entity.Post;
import com.n4marco.aoraforumbackend.modules.content.entity.PostRevision;
import com.n4marco.aoraforumbackend.modules.content.repository.ContentReviewRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.FeaturedPostRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRevisionRepository;
import com.n4marco.aoraforumbackend.modules.content.utils.PostUrls;
import com.n4marco.aoraforumbackend.modules.profile.repository.ProfileRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.entity.CategoryEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Base64;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PostQueryService {

    private static final int PAGE_SIZE = 15;

    private final PostRepository posts;
    private final PostRevisionRepository revisions;
    private final ContentReviewRepository reviews;
    private final ProfileRepository profiles;
    private final CategoryRepository categories;
    private final PostAccessService access;
    private final PostMediaService media;
    private final MediaService mediaUrls;
    private final FeaturedPostRepository featured;
    private final SystemConfigRepository configs;

    public Post require(UUID id) {
        return posts.findById(id).orElseThrow(() -> new ResourceNotFoundException("post", id.toString()));
    }

    public PostResponse get(UUID id, UUID actor) {
        Post post = require(id);
        boolean owner = actor != null && Objects.equals(post.getContent().getAuthorId(), actor);
        boolean reviewer = access.canReview(actor, post.getCategoryId());
        boolean published = post.getStatus().equals("PUBLISHED");
        boolean locked = post.getStatus().equals("LOCKED");
        boolean deleted = post.getStatus().equals("DELETED");

        PostRevision pending = post.getPendingRevisionId() == null
                ? null
                : revisions.findById(post.getPendingRevisionId()).orElseThrow();
        boolean canReviewPending = reviewer && pending != null && access.canReview(actor, pending.getCategoryId());
        boolean pendingVisible = owner || (canReviewPending
                && (!pending.getStatus().equals("DRAFT") || pending.getSubmittedAt() != null));
        boolean publicPost = post.getContent().getDeletedAt() == null && (published || locked);
        boolean deletedReviewer = reviewer && deleted;
        if (!publicPost && !owner && !pendingVisible && !deletedReviewer) {
            throw new ResourceNotFoundException("post", id.toString());
        }

        CategoryEntity category = categories.findById(post.getCategoryId()).orElseThrow();
        boolean canEdit = owner && !locked && !deleted;
        boolean canReview = !locked && !deleted && canReviewPending && pending.getStatus().equals("REVIEWING");
        boolean canLock = published && (owner || reviewer);
        boolean canUnlock = locked && (reviewer || (owner && "AUTHOR".equals(post.getLockSource())));
        boolean canDelete = !deleted && (owner || reviewer);
        boolean featuredInCategory = featured.existsByPostIdAndRouteKeyAndRevokedAtIsNull(
                id, "category:" + post.getCategoryId());
        boolean featuredHome = featured.existsByPostIdAndRouteKeyAndRevokedAtIsNull(id, "home");

        PostRevisionResponse publishedRevision = post.getPublishedRevisionId() == null
                ? null
                : revision(revisions.findById(post.getPublishedRevisionId()).orElseThrow());
        PostRevisionResponse pendingRevision = pendingVisible && pending != null ? revision(pending) : null;
        List<TagResponse> tags = post.getTags().stream()
                .map(TagResponse::from)
                .sorted(Comparator.comparing(TagResponse::name))
                .toList();

        return new PostResponse(
                id,
                post.getVersion(),
                post.getStatus(),
                category.getId(),
                category.getName(),
                post.isSpoiler(),
                post.getContent().getCreatedAt(),
                post.getPublishedAt(),
                author(post),
                canEdit,
                canReview,
                canLock,
                canUnlock,
                canDelete,
                published && category.isInteractive(),
                reviewer && published,
                access.isAdmin(actor) && published,
                featuredInCategory,
                featuredHome,
                publishedRevision,
                pendingRevision,
                tags
        );
    }

    public List<PostRevisionResponse> history(UUID id, UUID actor) {
        PostResponse visible = get(id, actor);
        Post post = require(id);
        boolean owner = actor != null && Objects.equals(post.getContent().getAuthorId(), actor);
        boolean staff = access.canReview(actor, post.getCategoryId());

        return revisions.findByPostIdOrderByNumberDesc(visible.id()).stream()
                .filter(revision -> owner || revision.getStatus().equals("PUBLISHED")
                        || (staff && access.canReview(actor, revision.getCategoryId())
                            && (!revision.getStatus().equals("DRAFT") || revision.getSubmittedAt() != null)))
                .map(this::revision)
                .toList();
    }

    public PostPageResponse list(UUID actor, boolean mine, UUID categoryId, String cursor) {
        Instant before = Instant.parse("9999-12-31T23:59:59Z");
        UUID beforeId = UUID.fromString("ffffffff-ffff-ffff-ffff-ffffffffffff");
        if (cursor != null && !cursor.isBlank()) {
            try {
                byte[] decoded = Base64.getUrlDecoder().decode(cursor);
                String[] values = new String(decoded, StandardCharsets.UTF_8).split("[|]");
                before = Instant.parse(values[0]);
                beforeId = UUID.fromString(values[1]);
            } catch (RuntimeException exception) {
                throw new IllegalArgumentException("Cursor không hợp lệ.");
            }
        }

        List<Post> found = mine
                ? posts.mine(actor, before, beforeId, PageRequest.of(0, PAGE_SIZE + 1))
                : posts.published(categoryId, before, beforeId, PageRequest.of(0, PAGE_SIZE + 1));
        List<Post> page = found.stream().limit(PAGE_SIZE).toList();
        String next = null;
        if (found.size() > PAGE_SIZE) {
            Post last = page.get(page.size() - 1);
            Instant at = mine ? last.getContent().getCreatedAt() : last.getPublishedAt();
            byte[] value = (at + "|" + last.getId()).getBytes(StandardCharsets.UTF_8);
            next = Base64.getUrlEncoder().withoutPadding().encodeToString(value);
        }

        return new PostPageResponse(page.stream().map(post -> summary(post, mine)).toList(), next);
    }

    public List<PostSummaryResponse> featured(UUID categoryId) {
        String route = categoryId == null ? "home" : "category:" + categoryId;
        Number configuredMaximum = (Number) configs.findById("featured.max_per_route")
                .orElseThrow().getValue().get("value");
        int maximum = configuredMaximum.intValue();

        return featured.findByRouteKeyAndRevokedAtIsNullOrderByPositionAsc(route).stream()
                .filter(item -> item.getPosition() < maximum)
                .map(item -> require(item.getPostId()))
                .filter(post -> post.getContent().getDeletedAt() == null
                        && Set.of("PUBLISHED", "LOCKED").contains(post.getStatus()))
                .map(post -> summary(post, false))
                .toList();
    }

    public PostPageResponse queue(UUID actor, int page) {
        if (page < 0) {
            throw new IllegalArgumentException("Trang không hợp lệ.");
        }

        Set<UUID> allowed = access.reviewCategories(actor);
        if (allowed.isEmpty()) {
            return new PostPageResponse(List.of(), null);
        }

        Slice<PostRevision> found = revisions.queue(allowed, PageRequest.of(page, PAGE_SIZE));
        List<PostSummaryResponse> items = found.getContent().stream()
                .map(revision -> summary(require(revision.getPostId()), revision))
                .toList();
        String next = found.hasNext() ? Integer.toString(page + 1) : null;
        return new PostPageResponse(items, next);
    }

    private PostSummaryResponse summary(Post post, boolean owner) {
        UUID revisionId = owner && post.getPendingRevisionId() != null
                ? post.getPendingRevisionId()
                : post.getPublishedRevisionId();
        PostRevision revision = revisions.findById(revisionId).orElseThrow();
        return summary(post, revision);
    }

    private PostSummaryResponse summary(Post post, PostRevision revision) {
        String text = revision.getBody().blocks().stream()
                .map(block -> block.text() == null ? "" : block.text())
                .collect(Collectors.joining(" "))
                .trim();
        String excerpt = text.substring(0, Math.min(180, text.length()));
        String categoryName = categories.findById(revision.getCategoryId()).orElseThrow().getName();
        List<PostMediaResponse> attachments = media.forRevision(revision.getId());
        List<PostBlock> videos = revision.getBody().blocks().stream()
                .filter(block -> block.type().equals("youtube") && PostUrls.youtubeId(block.url()) != null)
                .toList();
        PostMediaResponse thumbnail = revision.isSpoiler() ? null : thumbnail(attachments, videos);

        return new PostSummaryResponse(
                post.getId(),
                post.getVersion(),
                post.getStatus(),
                revision.getTitle(),
                excerpt,
                revision.getCategoryId(),
                categoryName,
                revision.isSpoiler(),
                author(post),
                post.getContent().getCreatedAt(),
                post.getPublishedAt(),
                revision.getStatus(),
                thumbnail,
                attachments.size() + videos.size()
        );
    }

    private PostMediaResponse thumbnail(List<PostMediaResponse> attachments, List<PostBlock> videos) {
        PostMediaResponse image = attachments.stream()
                .filter(attachment -> attachment.type().equals("IMAGE"))
                .findFirst()
                .orElse(null);
        if (image != null) {
            return image;
        }

        if (!videos.isEmpty()) {
            String id = PostUrls.youtubeId(videos.get(0).url());
            return new PostMediaResponse(null, "VIDEO", "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg",
                    "image/jpeg", 0);
        }

        return attachments.stream().findFirst().orElse(null);
    }

    private PostAuthorResponse author(Post post) {
        UUID authorId = post.getContent().getAuthorId();
        if (authorId == null) {
            return new PostAuthorResponse(null, "[Tài khoản đã xóa]", null);
        }

        return profiles.findById(authorId)
                .map(profile -> {
                    String avatarUrl = profile.getAvatar() == null
                            ? null
                            : mediaUrls.publicUrl(profile.getAvatar().getObjectKey());
                    return new PostAuthorResponse(authorId, profile.getDisplayName(), avatarUrl);
                })
                .orElse(new PostAuthorResponse(authorId, "[Tài khoản đã xóa]", null));
    }

    private PostRevisionResponse revision(PostRevision revision) {
        String reason = reviews.findByRevisionIdOrderByDecidedAtDesc(revision.getId()).stream()
                .filter(review -> review.getStatus().equals("DECIDED"))
                .map(review -> review.getReason() == null ? "" : review.getReason())
                .findFirst()
                .orElse(null);

        return new PostRevisionResponse(
                revision.getId(),
                revision.getNumber(),
                revision.getStatus(),
                revision.getTitle(),
                revision.getBody(),
                revision.getCategoryId(),
                revision.getTagIds(),
                revision.isSpoiler(),
                revision.getChangeSummary(),
                revision.getSubmittedLevel(),
                revision.getSubmittedAt(),
                revision.getReviewedAt(),
                reason,
                media.forRevision(revision.getId())
        );
    }
}
