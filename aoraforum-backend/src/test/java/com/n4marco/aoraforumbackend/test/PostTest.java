package com.n4marco.aoraforumbackend.test;

import com.n4marco.aoraforumbackend.core.entity.AuditLog;
import com.n4marco.aoraforumbackend.core.entity.OutboxEvent;
import com.n4marco.aoraforumbackend.core.entity.SystemConfig;
import com.n4marco.aoraforumbackend.core.repository.AuditLogRepository;
import com.n4marco.aoraforumbackend.core.repository.OutboxEventRepository;
import com.n4marco.aoraforumbackend.core.repository.SystemConfigRepository;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.content.dto.PostBlock;
import com.n4marco.aoraforumbackend.modules.content.dto.PostBody;
import com.n4marco.aoraforumbackend.modules.content.dto.PostFeatureRequest;
import com.n4marco.aoraforumbackend.modules.content.dto.PostMutationRequest;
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
import com.n4marco.aoraforumbackend.modules.content.service.PostAccessService;
import com.n4marco.aoraforumbackend.modules.content.service.PostMediaService;
import com.n4marco.aoraforumbackend.modules.content.service.PostQueryService;
import com.n4marco.aoraforumbackend.modules.content.service.PostService;
import com.n4marco.aoraforumbackend.modules.content.service.PostValidationService;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import tools.jackson.databind.json.JsonMapper;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class PostTest {
    @Mock private PostRepository postPosts;
    @Mock private ContentItemRepository postContents;
    @Mock private PostRevisionRepository postRevisions;
    @Mock private ContentReviewRepository postReviews;
    @Mock private PostOperationRepository postOperations;
    @Mock private AuditLogRepository postAudits;
    @Mock private OutboxEventRepository postOutbox;
    @Mock private PostQueryService postQuery;
    @Mock private PostValidationService postValidation;
    @Mock private PostMediaService postMedia;
    @Mock private PostAccessService postAccess;
    @Mock private FeaturedPostRepository postFeatured;
    @Mock private SystemConfigRepository postConfigs;
    @Mock private PostRetentionHoldRepository postHolds;
    private PostService postService;
    private final JsonMapper postMapper = JsonMapper.builder().findAndAddModules().build();
    private final UUID postId = UUID.randomUUID();
    private final UUID postOwner = UUID.randomUUID();
    private final UUID postReviewer = UUID.randomUUID();
    private final UUID postCategory = UUID.randomUUID();

    @BeforeEach
    void postSetUp() {
        postService = new PostService(postPosts, postContents, postRevisions, postReviews,
                postOperations, postAudits, postOutbox, postQuery, postValidation, postMedia,
                postAccess, postMapper, postFeatured, postConfigs, postHolds);
    }

    @Test
    @DisplayName("Lưu nháp chưa tạo yêu cầu duyệt")
    void postNewDraftCreatesOwnedContentAndDraftRevisionWithoutReviewOrNotification() {
        postStubNewWrite();
        PostWriteRequest request = postRequest("Draft title", postCategory, false);

        postService.write(postId, postOwner, request, false);

        ArgumentCaptor<ContentItem> content = ArgumentCaptor.forClass(ContentItem.class);
        ArgumentCaptor<Post> post = ArgumentCaptor.forClass(Post.class);
        ArgumentCaptor<PostRevision> revision = ArgumentCaptor.forClass(PostRevision.class);
        ArgumentCaptor<PostOperation> operation = ArgumentCaptor.forClass(PostOperation.class);
        verify(postContents).saveAndFlush(content.capture());
        verify(postPosts).saveAndFlush(post.capture());
        verify(postRevisions).saveAndFlush(revision.capture());
        verify(postOperations).save(operation.capture());
        assertThat(content.getValue().getAuthorId()).isEqualTo(postOwner);
        assertThat(post.getValue().getStatus()).isEqualTo("DRAFT");
        assertThat(post.getValue().getPendingRevisionId()).isEqualTo(revision.getValue().getId());
        assertThat(revision.getValue().getTitle()).isEqualTo("Draft title");
        assertThat(revision.getValue().getNumber()).isEqualTo(1);
        assertThat(revision.getValue().getStatus()).isEqualTo("DRAFT");
        assertThat(operation.getValue().getAction()).isEqualTo("DRAFT");
        verifyNoInteractions(postReviews, postOutbox);
    }

    @Test
    @DisplayName("Gửi bài tạo một yêu cầu duyệt")
    void postSubmitCreatesReviewingRevisionAndOnePendingReview() {
        postStubNewWrite();
        PostWriteRequest request = postRequest("Submit title", postCategory, false);

        postService.write(postId, postOwner, request, true);

        ArgumentCaptor<Post> post = ArgumentCaptor.forClass(Post.class);
        ArgumentCaptor<PostRevision> revision = ArgumentCaptor.forClass(PostRevision.class);
        ArgumentCaptor<ContentReview> review = ArgumentCaptor.forClass(ContentReview.class);
        verify(postPosts).saveAndFlush(post.capture());
        verify(postRevisions).saveAndFlush(revision.capture());
        verify(postReviews).save(review.capture());
        assertThat(post.getValue().getStatus()).isEqualTo("REVIEWING");
        assertThat(revision.getValue().getStatus()).isEqualTo("REVIEWING");
        assertThat(revision.getValue().getSubmittedAt()).isNotNull();
        assertThat(review.getValue().getRevisionId()).isEqualTo(revision.getValue().getId());
        assertThat(review.getValue().getStatus()).isEqualTo("PENDING");
        verifyNoInteractions(postOutbox);
    }

    @Test
    @DisplayName("Sửa nháp dùng lại revision hiện tại")
    void postEditingDraftReusesRevisionInsteadOfCreatingAnotherRevisionNumber() {
        Post post = postEntity();
        PostRevision revision = postRevision(post, "Old draft", postCategory, false);
        post.edit(revision.getId(), postCategory, false);
        when(postPosts.findById(postId)).thenReturn(Optional.of(post));
        when(postRevisions.findById(revision.getId())).thenReturn(Optional.of(revision));
        when(postRevisions.saveAndFlush(any(PostRevision.class))).thenAnswer(call -> call.getArgument(0));

        postService.write(postId, postOwner, postRequest("Updated draft", postCategory, true), false);

        verify(postRevisions).saveAndFlush(revision);
        verify(postRevisions, never()).lastNumber(any());
        assertThat(revision.getTitle()).isEqualTo("Updated draft");
        assertThat(revision.isSpoiler()).isTrue();
        assertThat(post.getPendingRevisionId()).isEqualTo(revision.getId());
        verifyNoInteractions(postReviews, postOutbox);
    }

    @Test
    @DisplayName("Bản sửa chưa duyệt không đổi nội dung công khai")
    void postPendingEditDoesNotChangePublishedCategoryOrSpoilerBeforeApproval() {
        Post post = postEntity();
        PostRevision published = postPublishedRevision(post);
        UUID nextCategory = UUID.randomUUID();
        when(postPosts.findById(postId)).thenReturn(Optional.of(post));
        when(postRevisions.lastNumber(postId)).thenReturn(1);
        when(postRevisions.saveAndFlush(any(PostRevision.class))).thenAnswer(call -> call.getArgument(0));

        postService.write(postId, postOwner, postRequest("Pending edit", nextCategory, true), false);

        ArgumentCaptor<PostRevision> revision = ArgumentCaptor.forClass(PostRevision.class);
        verify(postRevisions).saveAndFlush(revision.capture());
        assertThat(revision.getValue().getBaseRevisionId()).isEqualTo(published.getId());
        assertThat(revision.getValue().getNumber()).isEqualTo(2);
        assertThat(revision.getValue().getCategoryId()).isEqualTo(nextCategory);
        assertThat(post.getPublishedRevisionId()).isEqualTo(published.getId());
        assertThat(post.getCategoryId()).isEqualTo(postCategory);
        assertThat(post.isSpoiler()).isFalse();
        assertThat(post.getStatus()).isEqualTo("PUBLISHED");
        verify(postAccess).assertPosting(postOwner, postCategory);
        verify(postAccess).assertPosting(postOwner, nextCategory);
    }

    @Test
    @DisplayName("Chỉ tác giả được sửa bài")
    void postWriteRejectsSomeoneOtherThanTheAuthor() {
        when(postPosts.findById(postId)).thenReturn(Optional.of(postEntity()));

        postExpectError(() -> postService.write(postId, postReviewer,
                postRequest("Unauthorized edit", postCategory, false), false), HttpStatus.FORBIDDEN, "ERR_POST_OWNER");

        verify(postRevisions, never()).saveAndFlush(any());
        verify(postOperations, never()).save(any());
    }

    @Test
    @DisplayName("Version cũ không ghi revision hoặc thao tác")
    void postStaleVersionIsRejectedBeforeAnyRevisionOrOperationIsSaved() {
        when(postPosts.findById(postId)).thenReturn(Optional.of(postEntity()));
        PostWriteRequest ordinary = postRequest("Stale", postCategory, false);
        PostWriteRequest stale = new PostWriteRequest(ordinary.requestId(), 1, ordinary.title(), ordinary.body(),
                ordinary.categoryId(), ordinary.tagIds(), ordinary.spoiler());

        postExpectError(() -> postService.write(postId, postOwner, stale, false), HttpStatus.CONFLICT, "ERR_POST_VERSION");

        verify(postRevisions, never()).saveAndFlush(any());
        verify(postOperations, never()).save(any());
        verifyNoInteractions(postAudits, postOutbox);
    }

    @Test
    @DisplayName("Bài mới phải bắt đầu từ version không")
    void postNewPostCannotStartFromANonzeroVersion() {
        PostWriteRequest ordinary = postRequest("New post", postCategory, false);
        PostWriteRequest stale = new PostWriteRequest(ordinary.requestId(), 1, ordinary.title(), ordinary.body(),
                ordinary.categoryId(), ordinary.tagIds(), ordinary.spoiler());

        postExpectError(() -> postService.write(postId, postOwner, stale, false), HttpStatus.CONFLICT, "ERR_POST_VERSION");

        verifyNoInteractions(postContents);
        verify(postPosts, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("Bài chờ duyệt không được sửa hoặc xóa")
    void postReviewingSubmissionCannotBeEditedOrDeleted() {
        Post post = postEntity();
        PostRevision revision = postRevision(post, "Waiting", postCategory, true);
        post.edit(revision.getId(), postCategory, false);
        post.submit();
        when(postPosts.findById(postId)).thenReturn(Optional.of(post));
        when(postQuery.require(postId)).thenReturn(post);
        when(postRevisions.findById(revision.getId())).thenReturn(Optional.of(revision));

        postExpectError(() -> postService.write(postId, postOwner, postRequest("Changed", postCategory, false), false),
                HttpStatus.CONFLICT, "ERR_POST_STATE");
        postExpectError(() -> postService.mutate(postId, postOwner,
                new PostMutationRequest(UUID.randomUUID(), 0), "DELETE"), HttpStatus.CONFLICT, "ERR_POST_STATE");

        assertThat(post.getStatus()).isEqualTo("REVIEWING");
        assertThat(revision.getTitle()).isEqualTo("Waiting");
        verify(postRevisions, never()).saveAndFlush(any());
        verify(postOperations, never()).save(any());
    }

    @Test
    @DisplayName("Gửi lại cùng yêu cầu không ghi trùng")
    void postExactRequestReplayDoesNotRepeatValidationOrWrites() throws Exception {
        PostWriteRequest request = postRequest("Original", postCategory, false);
        when(postOperations.findById(request.requestId())).thenReturn(Optional.of(PostOperation.create(
                request.requestId(), postOwner, postId, "DRAFT", postHash(request))));

        postService.write(postId, postOwner, request, false);

        verify(postQuery).get(postId, postOwner);
        verifyNoInteractions(postPosts, postContents, postRevisions, postValidation, postMedia, postAccess, postAudits, postOutbox);
        verify(postOperations, never()).save(any());
    }

    @Test
    @DisplayName("Không dùng lại mã yêu cầu với dữ liệu khác")
    void postRequestIdCannotBeReusedWithChangedPayload() throws Exception {
        PostWriteRequest original = postRequest("Original", postCategory, false);
        PostWriteRequest changed = new PostWriteRequest(original.requestId(), 0, "Changed", original.body(),
                original.categoryId(), original.tagIds(), false);
        when(postOperations.findById(original.requestId())).thenReturn(Optional.of(PostOperation.create(
                original.requestId(), postOwner, postId, "DRAFT", postHash(original))));

        postExpectError(() -> postService.write(postId, postOwner, changed, false), HttpStatus.CONFLICT, "ERR_POST_REQUEST");

        verifyNoInteractions(postPosts, postValidation, postMedia, postAccess, postQuery);
    }

    @Test
    @DisplayName("Duyệt bài xuất bản revision và tạo thông báo")
    void postApprovalPublishesRevisionAndEmitsApprovedNotificationPayload() {
        Post post = postEntity();
        PostRevision revision = postRevision(post, "Approved title", postCategory, true);
        post.edit(revision.getId(), postCategory, false);
        post.submit();
        ContentReview review = postStubReview(post, revision);

        postService.review(postId, postReviewer, new PostReviewRequest(UUID.randomUUID(), 0, revision.getId(), true, null));

        assertThat(post.getStatus()).isEqualTo("PUBLISHED");
        assertThat(post.getPublishedRevisionId()).isEqualTo(revision.getId());
        assertThat(post.getPendingRevisionId()).isNull();
        assertThat(revision.getStatus()).isEqualTo("PUBLISHED");
        assertThat(review.getStatus()).isEqualTo("DECIDED");
        assertThat(review.getDecision()).isEqualTo("APPROVED");
        assertThat(review.getReviewerId()).isEqualTo(postReviewer);
        ArgumentCaptor<OutboxEvent> event = ArgumentCaptor.forClass(OutboxEvent.class);
        verify(postOutbox).save(event.capture());
        assertThat(event.getValue().getEventType()).isEqualTo("POST_PUBLISHED");
        assertThat(event.getValue().getPayload()).containsEntry("approved", true)
                .containsEntry("title", "Approved title").containsEntry("revisionId", revision.getId());
    }

    @Test
    @DisplayName("Từ chối bản sửa vẫn giữ bản công khai")
    void postRejectedEditKeepsPreviouslyPublishedRevisionVisible() {
        Post post = postEntity();
        PostRevision published = postPublishedRevision(post);
        PostRevision revision = postRevision(post, "Rejected edit", postCategory, true);
        post.edit(revision.getId(), postCategory, false);
        ContentReview review = postStubReview(post, revision);

        postService.review(postId, postReviewer,
                new PostReviewRequest(UUID.randomUUID(), 0, revision.getId(), false, "Please add evidence"));

        assertThat(post.getStatus()).isEqualTo("PUBLISHED");
        assertThat(post.getPublishedRevisionId()).isEqualTo(published.getId());
        assertThat(revision.getStatus()).isEqualTo("REJECTED");
        assertThat(review.getReason()).isEqualTo("Please add evidence");
        ArgumentCaptor<OutboxEvent> event = ArgumentCaptor.forClass(OutboxEvent.class);
        verify(postOutbox).save(event.capture());
        assertThat(event.getValue().getEventType()).isEqualTo("POST_REJECTED");
        assertThat(event.getValue().getPayload()).containsEntry("approved", false)
                .containsEntry("reason", "Please add evidence").containsEntry("revisionId", revision.getId());
    }

    @Test
    @DisplayName("Moderator không được tự duyệt bài")
    void postModeratorCannotReviewTheirOwnSubmission() {
        Post post = postEntity();
        PostRevision revision = postRevision(post, "Own submission", postCategory, true);
        post.edit(revision.getId(), postCategory, false);
        post.submit();
        when(postQuery.require(postId)).thenReturn(post);
        when(postRevisions.findById(revision.getId())).thenReturn(Optional.of(revision));

        postExpectError(() -> postService.review(postId, postOwner,
                new PostReviewRequest(UUID.randomUUID(), 0, revision.getId(), true, null)),
                HttpStatus.FORBIDDEN, "ERR_POST_REVIEW_CONFLICT");

        assertThat(revision.getStatus()).isEqualTo("REVIEWING");
        verifyNoInteractions(postReviews, postOutbox);
    }

    @Test
    @DisplayName("Từ chối bài phải có lý do")
    void postRejectionRequiresAnExplanation() {
        Post post = postEntity();
        PostRevision revision = postRevision(post, "Submission", postCategory, true);
        post.edit(revision.getId(), postCategory, false);
        post.submit();
        when(postQuery.require(postId)).thenReturn(post);
        when(postRevisions.findById(revision.getId())).thenReturn(Optional.of(revision));

        postExpectError(() -> postService.review(postId, postReviewer,
                new PostReviewRequest(UUID.randomUUID(), 0, revision.getId(), false, "  ")),
                HttpStatus.BAD_REQUEST, "ERR_POST_VALIDATION");

        verifyNoInteractions(postReviews, postOutbox);
    }

    @Test
    @DisplayName("Duyệt bài cần đúng một yêu cầu đang mở")
    void postApprovalRequiresExactlyOneOpenReview() {
        Post post = postEntity();
        PostRevision revision = postRevision(post, "Submission", postCategory, true);
        post.edit(revision.getId(), postCategory, false);
        post.submit();
        when(postQuery.require(postId)).thenReturn(post);
        when(postRevisions.findById(revision.getId())).thenReturn(Optional.of(revision));

        postExpectError(() -> postService.review(postId, postReviewer,
                new PostReviewRequest(UUID.randomUUID(), 0, revision.getId(), true, null)),
                HttpStatus.CONFLICT, "ERR_POST_VERSION");

        assertThat(revision.getStatus()).isEqualTo("REVIEWING");
        verifyNoInteractions(postOutbox);
    }

    @Test
    @DisplayName("Xóa bài lưu người xóa và gỡ mọi ghim")
    void postDeleteRecordsWhoDeletedAndRevokesEveryFeaturedRoute() {
        Post post = postEntity();
        postPublishedRevision(post);
        FeaturedPost home = FeaturedPost.create(postId, postReviewer, "home", 0);
        FeaturedPost category = FeaturedPost.create(postId, postReviewer, "category:" + postCategory, 0);
        when(postQuery.require(postId)).thenReturn(post);
        when(postFeatured.findByPostIdAndRevokedAtIsNull(postId)).thenReturn(List.of(home, category));

        postService.mutate(postId, postOwner, new PostMutationRequest(UUID.randomUUID(), 0), "DELETE");

        assertThat(post.getStatus()).isEqualTo("DELETED");
        assertThat(post.getDeletedBy()).isEqualTo(postOwner);
        assertThat(post.getContent().getDeletedAt()).isNotNull();
        assertThat(home.getRevokedAt()).isNotNull();
        assertThat(category.getRevokedAt()).isNotNull();
        verify(postOperations).save(any(PostOperation.class));
        verify(postAudits).save(any(AuditLog.class));
    }

    @Test
    @DisplayName("Tác giả được khôi phục bài vừa tự xóa")
    void postAuthorCanRestoreTheirOwnRecentlyDeletedPost() {
        Post post = postEntity();
        PostRevision published = postPublishedRevision(post);
        post.delete(postOwner);
        when(postQuery.require(postId)).thenReturn(post);

        postService.mutate(postId, postOwner, new PostMutationRequest(UUID.randomUUID(), 0), "RESTORE");

        assertThat(post.getStatus()).isEqualTo("PUBLISHED");
        assertThat(post.getPublishedRevisionId()).isEqualTo(published.getId());
        assertThat(post.getDeletedBy()).isNull();
        assertThat(post.getContent().getDeletedAt()).isNull();
    }

    @Test
    @DisplayName("Tác giả không tự khôi phục bài bị kiểm duyệt gỡ")
    void postAuthorCannotRestoreAStaffRemovedPost() {
        Post post = postEntity();
        postPublishedRevision(post);
        post.delete(postReviewer);
        when(postQuery.require(postId)).thenReturn(post);

        postExpectError(() -> postService.mutate(postId, postOwner,
                new PostMutationRequest(UUID.randomUUID(), 0), "RESTORE"), HttpStatus.FORBIDDEN, "ERR_POST_OWNER");

        assertThat(post.getStatus()).isEqualTo("DELETED");
        verify(postOperations, never()).save(any());
    }

    @Test
    @DisplayName("Không khôi phục bài đã xóa quá 30 ngày")
    void postRestoreWindowExpiresAfterThirtyDays() {
        Post post = postEntity();
        postPublishedRevision(post);
        post.delete(postOwner);
        ReflectionTestUtils.setField(post.getContent(), "deletedAt", Instant.now().minus(31, ChronoUnit.DAYS));
        when(postQuery.require(postId)).thenReturn(post);

        postExpectError(() -> postService.mutate(postId, postOwner,
                new PostMutationRequest(UUID.randomUUID(), 0), "RESTORE"), HttpStatus.CONFLICT, "ERR_POST_STATE");

        assertThat(post.getStatus()).isEqualTo("DELETED");
        verify(postOperations, never()).save(any());
    }

    @Test
    @DisplayName("Chỉ admin được ghim trang chủ")
    void postHomeFeaturingRequiresAdminEvenForAReviewer() {
        Post post = postEntity();
        postPublishedRevision(post);
        when(postQuery.require(postId)).thenReturn(post);

        postExpectError(() -> postService.feature(postId, postReviewer,
                new PostFeatureRequest(UUID.randomUUID(), 0, true, "home")), HttpStatus.FORBIDDEN, "ERR_POST_SCOPE");

        verifyNoInteractions(postFeatured, postConfigs);
    }

    @Test
    @DisplayName("Ghim chuyên mục dùng vị trí trống đầu tiên")
    void postCategoryFeaturingUsesTheFirstVacantPosition() {
        Post post = postEntity();
        postPublishedRevision(post);
        String route = "category:" + postCategory;
        when(postQuery.require(postId)).thenReturn(post);
        when(postFeatured.findByRouteKeyAndRevokedAtIsNullOrderByPositionAsc(route)).thenReturn(List.of(
                FeaturedPost.create(UUID.randomUUID(), postReviewer, route, 0),
                FeaturedPost.create(UUID.randomUUID(), postReviewer, route, 2)));
        postStubFeatureLimit(3);

        postService.feature(postId, postReviewer, new PostFeatureRequest(UUID.randomUUID(), 0, true, "category"));

        ArgumentCaptor<FeaturedPost> featured = ArgumentCaptor.forClass(FeaturedPost.class);
        verify(postFeatured).saveAndFlush(featured.capture());
        assertThat(featured.getValue().getPosition()).isEqualTo(1);
        assertThat(featured.getValue().getRouteKey()).isEqualTo(route);
        assertThat(featured.getValue().getPostId()).isEqualTo(postId);
    }

    @Test
    @DisplayName("Ghim đầy thay ghim cũ nhất trong cùng phạm vi")
    void postFullFeaturedRouteEvictsOldestEligiblePinAndKeepsOtherRoutes() {
        Post post = postEntity();
        postPublishedRevision(post);
        Post previous = postEntity(UUID.randomUUID());
        postPublishedRevision(previous);
        String route = "category:" + postCategory;
        FeaturedPost oldest = FeaturedPost.create(previous.getId(), postReviewer, route, 1);
        ReflectionTestUtils.setField(oldest, "featuredAt", Instant.parse("2025-01-01T00:00:00Z"));
        FeaturedPost newer = FeaturedPost.create(UUID.randomUUID(), postReviewer, route, 0);
        FeaturedPost outOfRange = FeaturedPost.create(UUID.randomUUID(), postReviewer, route, 2);
        ReflectionTestUtils.setField(outOfRange, "featuredAt", Instant.parse("2024-01-01T00:00:00Z"));
        FeaturedPost unrelatedHome = FeaturedPost.create(previous.getId(), postReviewer, "home", 0);
        when(postQuery.require(postId)).thenReturn(post);
        when(postQuery.require(previous.getId())).thenReturn(previous);
        when(postFeatured.findByRouteKeyAndRevokedAtIsNullOrderByPositionAsc(route))
                .thenReturn(List.of(newer, oldest, outOfRange));
        when(postFeatured.findByPostIdAndRevokedAtIsNull(previous.getId())).thenReturn(List.of(oldest, unrelatedHome));
        postStubFeatureLimit(2);

        postService.feature(postId, postReviewer, new PostFeatureRequest(UUID.randomUUID(), 0, true, "category"));

        ArgumentCaptor<FeaturedPost> featured = ArgumentCaptor.forClass(FeaturedPost.class);
        verify(postFeatured).saveAndFlush(featured.capture());
        assertThat(featured.getValue().getPosition()).isEqualTo(1);
        assertThat(oldest.getRevokedAt()).isNotNull();
        assertThat(newer.getRevokedAt()).isNull();
        assertThat(outOfRange.getRevokedAt()).isNull();
        assertThat(unrelatedHome.getRevokedAt()).isNull();
    }

    @Test
    @DisplayName("Gửi lại yêu cầu bảo toàn không ghi trùng")
    void postIdenticalRetentionHoldReplayDoesNotApplyVersionCheckOrWriteAgain() {
        Post post = postEntity();
        UUID id = UUID.randomUUID();
        Instant expiresAt = Instant.now().plus(7, ChronoUnit.DAYS);
        PostRetentionHold existing = PostRetentionHold.create(id, postId, "Legal request", expiresAt);
        when(postQuery.require(postId)).thenReturn(post);
        when(postHolds.findById(id)).thenReturn(Optional.of(existing));

        postService.hold(postId, postReviewer, new PostRetentionHoldRequest(id, 999, "  Legal request  ", expiresAt));

        verify(postQuery).get(postId, postReviewer);
        verify(postHolds, never()).save(any());
        verify(postPosts, never()).flush();
        verifyNoInteractions(postAudits);
    }

    @Test
    @DisplayName("Mã bảo toàn không dùng lại cho lý do khác")
    void postRetentionHoldIdCannotBeReusedWithDifferentReason() {
        Post post = postEntity();
        UUID id = UUID.randomUUID();
        PostRetentionHold existing = PostRetentionHold.create(id, postId, "Original request", null);
        when(postQuery.require(postId)).thenReturn(post);
        when(postHolds.findById(id)).thenReturn(Optional.of(existing));

        postExpectError(() -> postService.hold(postId, postReviewer,
                new PostRetentionHoldRequest(id, 0, "Changed request", null)), HttpStatus.CONFLICT, "ERR_POST_VERSION");

        verify(postHolds, never()).save(any());
        verify(postPosts, never()).flush();
    }

    @Test
    @DisplayName("Tạo bảo toàn lưu lý do và hạn hiệu lực")
    void postNewRetentionHoldStoresTrimmedReasonAndFutureExpiry() {
        Post post = postEntity();
        UUID id = UUID.randomUUID();
        Instant expiresAt = Instant.now().plus(7, ChronoUnit.DAYS);
        when(postQuery.require(postId)).thenReturn(post);

        postService.hold(postId, postReviewer,
                new PostRetentionHoldRequest(id, 0, "  Preserve evidence  ", expiresAt));

        ArgumentCaptor<PostRetentionHold> hold = ArgumentCaptor.forClass(PostRetentionHold.class);
        verify(postHolds).save(hold.capture());
        assertThat(hold.getValue().getId()).isEqualTo(id);
        assertThat(hold.getValue().getPostId()).isEqualTo(postId);
        assertThat(hold.getValue().getReason()).isEqualTo("Preserve evidence");
        assertThat(hold.getValue().getExpiresAt()).isEqualTo(expiresAt);
        verify(postAccess).assertReviewer(postReviewer, postCategory);
        verify(postAudits).save(any(AuditLog.class));
    }

    @Test
    @DisplayName("Gỡ bảo toàn lần nữa giữ thời điểm gốc")
    void postReleaseRetentionHoldKeepsTheOriginalReleaseTimeOnRetry() {
        Post post = postEntity();
        UUID id = UUID.randomUUID();
        PostRetentionHold hold = PostRetentionHold.create(id, postId, "Preserve evidence", null);
        when(postQuery.require(postId)).thenReturn(post);
        when(postHolds.findById(id)).thenReturn(Optional.of(hold));

        postService.releaseHold(postId, id, postReviewer);
        Instant releasedAt = hold.getReleasedAt();
        postService.releaseHold(postId, id, postReviewer);

        assertThat(releasedAt).isNotNull();
        assertThat(hold.getReleasedAt()).isEqualTo(releasedAt);
    }

    @Test
    @DisplayName("Đổi chuyên mục chỉ gỡ ghim chuyên mục cũ")
    void postApprovingCategoryChangeRevokesOldCategoryPinAndPreservesHomePin() {
        Post post = postEntity();
        postPublishedRevision(post);
        UUID nextCategory = UUID.randomUUID();
        PostRevision revision = postRevision(post, "Move category", nextCategory, true);
        post.edit(revision.getId(), nextCategory, false);
        postStubReview(post, revision);
        FeaturedPost categoryPin = FeaturedPost.create(postId, postReviewer, "category:" + postCategory, 0);
        FeaturedPost homePin = FeaturedPost.create(postId, postReviewer, "home", 0);
        when(postFeatured.findByPostIdAndRevokedAtIsNull(postId)).thenReturn(List.of(categoryPin, homePin));

        postService.review(postId, postReviewer,
                new PostReviewRequest(UUID.randomUUID(), 0, revision.getId(), true, null));

        assertThat(post.getCategoryId()).isEqualTo(nextCategory);
        assertThat(post.getPublishedRevisionId()).isEqualTo(revision.getId());
        assertThat(categoryPin.getRevokedAt()).isNotNull();
        assertThat(homePin.getRevokedAt()).isNull();
        verify(postAccess).assertReviewer(postReviewer, postCategory);
        verify(postAccess).assertReviewer(postReviewer, nextCategory);
    }

    private void postStubNewWrite() {
        when(postContents.saveAndFlush(any(ContentItem.class))).thenAnswer(call -> call.getArgument(0));
        when(postPosts.saveAndFlush(any(Post.class))).thenAnswer(call -> {
            Post post = call.getArgument(0);
            // @MapsId is assigned by JPA in integration tests; this fixture supplies that persisted identity.
            ReflectionTestUtils.setField(post, "id", postId);
            return post;
        });
        when(postRevisions.saveAndFlush(any(PostRevision.class))).thenAnswer(call -> call.getArgument(0));
    }

    private Post postEntity() {
        return postEntity(postId);
    }

    private Post postEntity(UUID id) {
        Post post = Post.create(ContentItem.create(id, postOwner), postCategory);
        ReflectionTestUtils.setField(post, "id", id);
        return post;
    }

    private PostWriteRequest postRequest(String title, UUID category, boolean spoiler) {
        PostBlock block = new PostBlock("paragraph", "text", "Useful body", false, false,
                null, null, null, null, null, null);
        return new PostWriteRequest(UUID.randomUUID(), 0, title, new PostBody(List.of(block)), category, List.of(), spoiler);
    }

    private PostRevision postRevision(Post post, String title, UUID category, boolean submitted) {
        PostRevision revision = PostRevision.create(post, postOwner, 1);
        revision.update(postRequest(title, category, false));
        if (submitted) revision.submit();
        return revision;
    }

    private PostRevision postPublishedRevision(Post post) {
        PostRevision revision = postRevision(post, "Published title", postCategory, true);
        revision.approve();
        post.publish(revision);
        return revision;
    }

    private ContentReview postStubReview(Post post, PostRevision revision) {
        ContentReview review = ContentReview.pending(revision.getId());
        when(postQuery.require(postId)).thenReturn(post);
        when(postRevisions.findById(revision.getId())).thenReturn(Optional.of(revision));
        when(postReviews.findByRevisionIdAndStatusIn(revision.getId(), List.of("PENDING", "CLAIMED")))
                .thenReturn(List.of(review));
        when(postReviews.findByRevisionIdOrderByDecidedAtDesc(revision.getId())).thenReturn(List.of(review));
        return review;
    }

    private void postStubFeatureLimit(int maximum) {
        SystemConfig config = new SystemConfig();
        config.update(Map.of("value", maximum), postReviewer);
        when(postConfigs.findById("featured.max_per_route")).thenReturn(Optional.of(config));
    }

    private String postHash(Object request) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(postMapper.writeValueAsBytes(request)));
    }

    private void postExpectError(ThrowingCallable action, HttpStatus status, String code) {
        assertThatThrownBy(action).isInstanceOfSatisfying(AuthException.class, failure -> {
            assertThat(failure.getStatus()).isEqualTo(status);
            assertThat(failure.getErrorCode()).isEqualTo(code);
        });
    }
}

