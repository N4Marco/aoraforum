package com.n4marco.aoraforumbackend.modules.moderation.service;

import com.n4marco.aoraforumbackend.integration.media.service.MediaService;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.content.dto.PostAuthorResponse;
import com.n4marco.aoraforumbackend.modules.content.entity.ContentItem;
import com.n4marco.aoraforumbackend.modules.content.entity.Post;
import com.n4marco.aoraforumbackend.modules.content.entity.PostRevision;
import com.n4marco.aoraforumbackend.modules.content.repository.ContentItemRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRevisionRepository;
import com.n4marco.aoraforumbackend.modules.content.service.PostMediaService;
import com.n4marco.aoraforumbackend.modules.profile.repository.ProfileRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.CategoryRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.TagRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ModerationTargetService {

    private final ContentItemRepository contents;
    private final PostRepository posts;
    private final PostRevisionRepository revisions;
    private final PostMediaService media;
    private final ProfileRepository profiles;
    private final CategoryRepository categories;
    private final TagRepository tags;
    private final MediaService mediaUrls;

    public record Target(ContentItem content, Post post) {
    }

    public Target get(UUID id) {
        ContentItem content = contents.findById(id).orElseThrow(() -> missing());
        if (!content.getContentType().equals("POST")) {
            throw missing();
        }
        Post post = posts.findById(id).orElseThrow(() -> missing());
        if (post.getPurgedAt() != null) {
            throw missing();
        }
        return new Target(content, post);
    }

    public boolean publicContent(Target target) {
        return target.content().getDeletedAt() == null
                && target.post().getContent().getDeletedAt() == null
                && (target.post().getStatus().equals("PUBLISHED") || target.post().getStatus().equals("LOCKED"));
    }

    public Map<String, Object> snapshot(Target target) {
        Map<String, Object> result = new LinkedHashMap<>();
        Post post = target.post();
        result.put("postId", post.getId().toString());
        result.put("status", post.getStatus());
        result.put("spoiler", post.isSpoiler());
        result.put("revisionId", post.getPublishedRevisionId() == null ? "" : post.getPublishedRevisionId().toString());
        result.put("version", post.getVersion());
        result.put("deleted", target.content().getDeletedAt() != null);
        result.put("title", post.getPublishedRevisionId() == null ? "[Bài viết]" :
                revisions.findById(post.getPublishedRevisionId()).orElseThrow().getTitle());
        if (post.getPublishedRevisionId() != null) {
            result.put("body", revisions.findById(post.getPublishedRevisionId()).orElseThrow().getBody());
            result.put("media", media.forRevision(post.getPublishedRevisionId()));
        }
        addArticleMetadata(result, post);
        return result;
    }

    public Map<String, Object> enrichSnapshot(Map<String, Object> snapshot, UUID targetId) {
        Map<String, Object> result = new LinkedHashMap<>(snapshot);
        UUID postId = snapshot.get("postId") instanceof String value ? UUID.fromString(value)
                : targetId;
        posts.findById(postId).filter(post -> post.getPurgedAt() == null)
                .ifPresent(post -> addArticleMetadata(result, post));
        return result;
    }

    private void addArticleMetadata(Map<String, Object> result, Post post) {
        String revisionId = String.valueOf(result.getOrDefault("revisionId", ""));
        PostRevision revision = revisionId.isEmpty() ? null
                : revisions.findById(UUID.fromString(revisionId)).orElse(null);
        UUID authorId = post.getContent().getAuthorId();
        PostAuthorResponse author = authorId == null ? new PostAuthorResponse(null, "[Tài khoản đã xóa]", null)
                : profiles.findById(authorId).map(profile -> new PostAuthorResponse(authorId, profile.getDisplayName(),
                        profile.getAvatar() == null ? null : mediaUrls.publicUrl(profile.getAvatar().getObjectKey())))
                        .orElse(new PostAuthorResponse(authorId, "[Tài khoản đã xóa]", null));
        result.putIfAbsent("author", author);
        UUID categoryId = revision == null ? post.getCategoryId() : revision.getCategoryId();
        result.putIfAbsent("categoryName", categories.findById(categoryId).orElseThrow().getName());
        if (revision != null) {
            result.putIfAbsent("tags", tags.findAllById(revision.getTagIds()).stream().map(TagResponse::from).toList());
            result.putIfAbsent("date", revision.getReviewedAt() == null ? revision.getCreatedAt().toString()
                    : revision.getReviewedAt().toString());
        }
    }

    public void spoiler(Target target, boolean value) {
        target.post().markSpoiler(value);
        revisions.findById(target.post().getPublishedRevisionId()).orElseThrow().markSpoiler(value);
    }

    public void hide(Target target, UUID actor) {
        target.post().delete(actor);
    }

    public void restore(Target target, Map<String, Object> state) {
        if (Boolean.TRUE.equals(state.get("deleted"))) {
            return;
        }
        if (target.content().getDeletedAt() != null) {
            target.post().restore();
        }
        spoiler(target, Boolean.TRUE.equals(state.get("spoiler")));
    }

    private static AuthException missing() {
        return new AuthException(HttpStatus.NOT_FOUND, "ERR_CONTENT_NOT_FOUND", "Nội dung không còn khả dụng.");
    }
}
