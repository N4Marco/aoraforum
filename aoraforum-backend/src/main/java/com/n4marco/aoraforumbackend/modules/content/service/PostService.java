package com.n4marco.aoraforumbackend.modules.content.service;

import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.content.dto.PostResponse;
import com.n4marco.aoraforumbackend.modules.content.dto.PostReviewClaimRequest;
import com.n4marco.aoraforumbackend.modules.content.dto.PostReviewRequest;
import com.n4marco.aoraforumbackend.modules.content.dto.PostWriteRequest;
import com.n4marco.aoraforumbackend.modules.content.entity.Post;
import com.n4marco.aoraforumbackend.modules.content.entity.PostRevision;
import com.n4marco.aoraforumbackend.modules.content.entity.PostStatus;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRepository;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRevisionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Objects;
import java.util.UUID;

@Service
@Transactional
@RequiredArgsConstructor
public class PostService {

    private final PostRepository posts;
    private final PostRevisionRepository revisions;
    private final PostAccessService access;
    private final PostValidationService validation;
    private final PostMediaService media;
    private final PostQueryService query;

    // Lưu nháp hoặc gửi bản đang soạn.
    public PostResponse write(UUID id, UUID actor, PostWriteRequest request, boolean submit) {
        access.assertPosting(actor);
        validation.validate(request, submit);
        validation.tags(request.categoryId(), request.tagIds());
        media.validate(request.body(), actor);

        Post post = posts.findById(id).orElseGet(() -> posts.save(Post.create(id, actor)));
        if (!actor.equals(post.getAuthorId())) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_POST_OWNER", "Chỉ tác giả được chỉnh sửa bài.");
        }
        checkVersion(post, request.baseVersion());

        PostRevision revision = query.findRevision(post.getPendingRevisionId());
        if (revision != null && revision.getStatus() == PostStatus.REVIEWING) {
            throw conflict("Bản gửi đang chờ duyệt.");
        }
        if (revision == null || revision.getStatus() != PostStatus.DRAFT) {
            revision = PostRevision.draft(post.getId());
        }
        revision.write(request);
        if (submit) {
            revision.submit();
        }

        revision = revisions.save(revision);
        post.edit(revision.getId());
        return saveAndRead(post, actor);
    }

    // Ghi hoặc nhả người nhận duyệt.
    public PostResponse claim(UUID id, UUID actor, PostReviewClaimRequest request, boolean release) {
        Post post = query.require(id);
        checkVersion(post, request.baseVersion());
        PostRevision revision = reviewable(post, actor, request.revisionId());
        UUID reviewer = revision.getReviewerId();

        if (release) {
            assertClaimOwner(revision, actor);
            revision.claim(null);
        } else {
            if (reviewer != null && !reviewer.equals(actor) && !access.isAdmin(actor)) {
                throw new AuthException(HttpStatus.CONFLICT, "ERR_POST_CLAIMED", "Bài đã có người nhận duyệt.");
            }
            revision.claim(actor);
        }
        return saveAndRead(post, actor);
    }

    // Quyết định trên bản đã claim.
    public PostResponse review(UUID id, UUID actor, PostReviewRequest request) {
        Post post = query.require(id);
        checkVersion(post, request.baseVersion());
        PostRevision revision = reviewable(post, actor, request.revisionId());
        assertClaimOwner(revision, actor);

        String reason = request.reason() == null ? "" : request.reason().trim();
        if (!request.approve() && reason.isBlank()) {
            throw new AuthException(HttpStatus.BAD_REQUEST, "ERR_POST_REVIEW_REASON", "Nhập lý do từ chối.");
        }
        if (request.approve()) {
            validation.tags(revision.getCategoryId(), revision.getTagIds());
            media.validate(revision.getBody(), post.getAuthorId());
            post.publish(revision.getId());
        }
        revision.decide(request.approve(), reason);
        return saveAndRead(post, actor);
    }

    // Kiểm bản chờ và quyền theo chuyên mục.
    private PostRevision reviewable(Post post, UUID actor, UUID revisionId) {
        if (!Objects.equals(post.getPendingRevisionId(), revisionId)) {
            throw conflict("Phiên bản không còn trong hàng chờ.");
        }
        PostRevision revision = query.findRevision(revisionId);
        if (revision == null || revision.getStatus() != PostStatus.REVIEWING) {
            throw conflict("Phiên bản không còn trong hàng chờ.");
        }
        PostRevision published = query.findRevision(post.getPublishedRevisionId());
        if (!access.canReview(actor, revision.getCategoryId())
                || (published != null && !access.canReview(actor, published.getCategoryId()))) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_POST_SCOPE", "Bạn không có quyền duyệt chuyên mục này.");
        }
        if (actor.equals(post.getAuthorId()) && !access.isAdmin(actor)) {
            throw new AuthException(HttpStatus.FORBIDDEN, "ERR_POST_REVIEW_CONFLICT", "QTV không được duyệt bài của mình.");
        }
        return revision;
    }

    // Kiểm người đang giữ claim.
    private void assertClaimOwner(PostRevision revision, UUID actor) {
        if (!actor.equals(revision.getReviewerId())) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_POST_CLAIM_REQUIRED", "Hãy nhận duyệt trước khi xử lý.");
        }
    }

    // Từ chối thao tác từ dữ liệu cũ.
    private void checkVersion(Post post, long expected) {
        if (post.getVersion() != expected) {
            throw conflict("Bài viết đã thay đổi. Hãy tải lại.");
        }
    }

    // Tăng version và đọc kết quả.
    private PostResponse saveAndRead(Post post, UUID actor) {
        post.touch();
        posts.flush();
        return query.get(post.getId(), actor);
    }

    // Trả lỗi trạng thái đã đổi.
    private AuthException conflict(String message) {
        return new AuthException(HttpStatus.CONFLICT, "ERR_POST_STATE", message);
    }
}
