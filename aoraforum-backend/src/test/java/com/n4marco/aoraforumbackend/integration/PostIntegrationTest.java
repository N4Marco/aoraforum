package com.n4marco.aoraforumbackend.integration;

import com.n4marco.aoraforumbackend.core.exception.ResourceNotFoundException;
import com.n4marco.aoraforumbackend.modules.auth.enums.RoleScopeType;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagGroupRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.enums.TaxonomyStatus;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PostIntegrationTest extends BusinessIntegrationSupport {

    @Test
    @DisplayName("Bản nháp riêng tư và chỉ tác giả được sửa")
    void draftIsPrivateAndOnlyItsOwnerCanEditThePersistedRevision() {
        var category = category(null);
        var draft = draft(category.id());
        assertThatThrownBy(() -> query.get(draft.id(), OTHER)).isInstanceOf(ResourceNotFoundException.class);
        var before = counts();
        assertError("ERR_POST_OWNER", () -> posts.write(draft.id(), OTHER, write(draft.version(), category.id(), "Intrusion"), false));
        assertThat(counts()).isEqualTo(before);
        var updated = posts.write(draft.id(), AUTHOR, write(draft.version(), category.id(), "Updated draft"), false);
        assertThat(updated.pendingRevision().id()).isEqualTo(draft.pendingRevision().id());
        assertThat(updated.pendingRevision().title()).isEqualTo("Updated draft");
        assertThat(updated.version()).isGreaterThan(draft.version());
        assertThat(number("SELECT count(*) FROM post_revisions WHERE post_id = ?", draft.id())).isEqualTo(1);
    }

    @Test
    @DisplayName("Gửi nháp tạo yêu cầu duyệt và khóa sửa xóa")
    void submittingDraftCreatesOneReviewAndFreezesEditingAndDeletion() {
        var category = category(null);
        var draft = draft(category.id());
        var submitted = posts.write(draft.id(), AUTHOR, write(draft.version(), category.id(), "Ready"), true);
        assertThat(submitted.status()).isEqualTo("REVIEWING");
        assertThat(number("SELECT count(*) FROM content_reviews WHERE revision_id = ? AND status = 'PENDING'", submitted.pendingRevision().id())).isEqualTo(1);
        var before = counts();
        assertError("ERR_POST_STATE", () -> posts.write(draft.id(), AUTHOR, write(submitted.version(), category.id(), "Change"), false));
        assertError("ERR_POST_STATE", () -> posts.mutate(draft.id(), AUTHOR, mutation(submitted.version()), "DELETE"));
        assertThat(counts()).isEqualTo(before);
    }

    @Test
    @DisplayName("Duyệt bài ghi thẻ và outbox một lần")
    void approvalPublishesTagsAndOutboxAtomicallyAndReplayingDecisionCreatesNothingExtra() {
        var category = category(null);
        var group = groups.save(null, new TagGroupRequest("Group", TaxonomyStatus.ACTIVE, 0), ADMIN);
        var tag = taxonomy.saveTag(null, new TagRequest("Tag", "tag", TaxonomyStatus.ACTIVE, group.id()), ADMIN);
        UUID id = UUID.randomUUID();
        var submitted = posts.write(id, AUTHOR, write(UUID.randomUUID(), 0, category.id(), "Published title", List.of(tag.id()), false), true);
        var decision = reviewRequest(submitted, true, null);
        var published = posts.review(id, MODERATOR, decision);
        assertThat(published.status()).isEqualTo("PUBLISHED");
        assertThat(query.get(id, null).publishedRevision().title()).isEqualTo("Published title");
        assertThat(query.get(id, null).tags()).extracting(value -> value.id()).containsExactly(tag.id());
        assertThat(number("SELECT count(*) FROM outbox_events WHERE aggregate_id = ? AND event_type = 'POST_PUBLISHED'", id)).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT payload ->> 'approved' FROM outbox_events WHERE aggregate_id = ?", String.class, id)).isEqualTo("true");
        var before = counts();
        assertThat(posts.review(id, MODERATOR, decision).version()).isEqualTo(published.version());
        assertThat(counts()).isEqualTo(before);
    }

    @Test
    @DisplayName("Thẻ bị lưu trữ khiến quyết định duyệt rollback")
    void approvalFailureAfterTagArchivalRollsBackTheDecisionAndAllPublicationSideEffects() {
        var category = category(null);
        var group = groups.save(null, new TagGroupRequest("Group", TaxonomyStatus.ACTIVE, 0), ADMIN);
        var tag = taxonomy.saveTag(null, new TagRequest("Tag", "tag", TaxonomyStatus.ACTIVE, group.id()), ADMIN);
        var submitted = posts.write(UUID.randomUUID(), AUTHOR,
                write(UUID.randomUUID(), 0, category.id(), "Awaiting review", List.of(tag.id()), false), true);
        taxonomy.saveTag(tag.id(), new TagRequest("Tag", "tag", TaxonomyStatus.ARCHIVED, group.id()), ADMIN);
        var before = counts();

        assertError("ERR_TAG_ARCHIVED", () -> posts.review(submitted.id(), MODERATOR, reviewRequest(submitted, true, null)));

        assertThat(counts()).isEqualTo(before);
        var unchanged = query.get(submitted.id(), AUTHOR);
        assertThat(unchanged.status()).isEqualTo("REVIEWING");
        assertThat(unchanged.version()).isEqualTo(submitted.version());
        assertThat(unchanged.pendingRevision().status()).isEqualTo("REVIEWING");
        assertThat(number("SELECT count(*) FROM content_reviews WHERE revision_id = ? AND status = 'PENDING' AND decided_at IS NULL",
                submitted.pendingRevision().id())).isEqualTo(1);
        assertThat(number("SELECT count(*) FROM post_tags WHERE post_id = ?", submitted.id())).isZero();
    }

    @Test
    @DisplayName("Từ chối có lý do và cho phép gửi revision mới")
    void rejectionRequiresReasonAndResubmittingCreatesANewReviewableRevision() {
        var submitted = submitted(category(null).id());
        var before = counts();
        assertError("ERR_POST_VALIDATION", () -> posts.review(submitted.id(), MODERATOR, reviewRequest(submitted, false, " ")));
        assertThat(counts()).isEqualTo(before);
        var rejected = posts.review(submitted.id(), MODERATOR, reviewRequest(submitted, false, "Needs evidence"));
        assertThat(rejected.status()).isEqualTo("REJECTED");
        assertThat(rejected.pendingRevision().reviewReason()).isEqualTo("Needs evidence");
        assertThat(number("SELECT count(*) FROM outbox_events WHERE event_type = 'POST_REJECTED'")).isEqualTo(1);
        var retry = posts.write(rejected.id(), AUTHOR, write(rejected.version(), rejected.categoryId(), "Corrected"), true);
        assertThat(retry.pendingRevision().id()).isNotEqualTo(rejected.pendingRevision().id());
        assertThat(retry.pendingRevision().number()).isEqualTo(2);
        assertThat(number("SELECT count(*) FROM content_reviews WHERE status = 'PENDING'")).isEqualTo(1);
    }

    @Test
    @DisplayName("Giữ bản công khai đến khi bản sửa được duyệt")
    void publishedContentStaysPublicUntilAnEditedRevisionIsApproved() {
        var original = publish(category(null).id());
        var destination = category(null);
        var edit = posts.write(original.id(), AUTHOR,
                write(UUID.randomUUID(), original.version(), destination.id(), "Unapproved replacement", List.of(), true), true);
        var publicView = query.get(original.id(), null);
        assertThat(publicView.categoryId()).isEqualTo(original.categoryId());
        assertThat(publicView.spoiler()).isFalse();
        assertThat(publicView.pendingRevision()).isNull();
        assertThat(publicView.publishedRevision().title()).isEqualTo(original.publishedRevision().title());
        var rejected = posts.review(edit.id(), MODERATOR, reviewRequest(edit, false, "Keep original"));
        assertThat(query.get(edit.id(), null).publishedRevision().id()).isEqualTo(original.publishedRevision().id());
        var resubmitted = posts.write(edit.id(), AUTHOR,
                write(UUID.randomUUID(), rejected.version(), destination.id(), "Approved replacement", List.of(), true), true);
        posts.review(edit.id(), MODERATOR, reviewRequest(resubmitted, true, null));
        assertThat(query.get(edit.id(), null).categoryId()).isEqualTo(destination.id());
        assertThat(query.get(edit.id(), null).spoiler()).isTrue();
        assertThat(query.get(edit.id(), null).publishedRevision().title()).isEqualTo("Approved replacement");
    }

    @Test
    @DisplayName("Version cũ không ghi revision hoặc tác động phụ")
    void stalePostVersionRollsBackRevisionOperationAuditAndOutbox() {
        var draft = draft(category(null).id());
        var current = posts.write(draft.id(), AUTHOR, write(draft.version(), draft.categoryId(), "Current"), false);
        var before = counts();
        assertError("ERR_POST_VERSION", () -> posts.write(draft.id(), AUTHOR, write(draft.version(), draft.categoryId(), "Stale"), true));
        assertThat(counts()).isEqualTo(before);
        assertThat(query.get(draft.id(), AUTHOR).pendingRevision().title()).isEqualTo("Current");
        assertThat(query.get(draft.id(), AUTHOR).version()).isEqualTo(current.version());
    }

    @Test
    @DisplayName("Gửi lại yêu cầu không ghi trùng hoặc đổi chủ thể")
    void writeRequestReplayIsIdempotentAndCannotBeReusedWithDifferentPayloadOrActor() {
        var category = category(null);
        UUID id = UUID.randomUUID();
        var request = write(0, category.id(), "Draft");
        var first = posts.write(id, AUTHOR, request, false);
        var before = counts();
        assertThat(posts.write(id, AUTHOR, request, false).version()).isEqualTo(first.version());
        assertError("ERR_POST_REQUEST", () -> posts.write(id, OTHER, request, false));
        assertError("ERR_POST_REQUEST", () -> posts.write(id, AUTHOR,
                write(request.requestId(), first.version(), category.id(), "Changed", List.of(), false), false));
        assertThat(counts()).isEqualTo(before);
    }

    @Test
    @DisplayName("Duyệt bài tuân thủ phạm vi và chống tự duyệt")
    void reviewHonorsCategoryScopeAndPreventsModeratorSelfReviewWhileAdminCanResolve() {
        var parent = category(null);
        var child = category(parent.id());
        var outside = category(null);
        transaction.executeWithoutResult(status -> {
            assignments.findByUserIdAndRevokedAtIsNull(MODERATOR).forEach(value -> value.revoke(Instant.now()));
            assignments.flush();
            grantFixture(MODERATOR, "MODERATOR", RoleScopeType.CATEGORY, parent.id());
            grantFixture(AUTHOR, "MODERATOR", RoleScopeType.GLOBAL, null);
        });
        var permitted = submitted(child.id());
        posts.review(permitted.id(), MODERATOR, reviewRequest(permitted, true, null));
        var forbidden = submitted(outside.id());
        var before = counts();
        assertError("ERR_POST_SCOPE", () -> posts.review(forbidden.id(), MODERATOR, reviewRequest(forbidden, true, null)));
        assertError("ERR_POST_REVIEW_CONFLICT", () -> posts.review(forbidden.id(), AUTHOR, reviewRequest(forbidden, true, null)));
        assertThat(counts()).isEqualTo(before);
        assertThat(posts.review(forbidden.id(), ADMIN, reviewRequest(forbidden, true, null)).status()).isEqualTo("PUBLISHED");
    }

    @Test
    @DisplayName("Khôi phục bài tự xóa trong thời hạn cho phép")
    void ownerCanDeleteAndRestoreWithinRetentionButExpiredDeletionRemainsDeleted() {
        var published = publish(category(null).id());
        var deleted = posts.mutate(published.id(), AUTHOR, mutation(published.version()), "DELETE");
        assertThat(deleted.status()).isEqualTo("DELETED");
        assertThatThrownBy(() -> query.get(deleted.id(), null)).isInstanceOf(ResourceNotFoundException.class);
        var restored = posts.mutate(deleted.id(), AUTHOR, mutation(deleted.version()), "RESTORE");
        assertThat(restored.status()).isEqualTo("PUBLISHED");
        assertThat(query.get(restored.id(), null).publishedRevision().id()).isEqualTo(published.publishedRevision().id());
        var deletedAgain = posts.mutate(restored.id(), AUTHOR, mutation(restored.version()), "DELETE");
        jdbc.update("UPDATE content_items SET deleted_at = CURRENT_TIMESTAMP - interval '31 days' WHERE id = ?", restored.id());
        assertError("ERR_POST_STATE", () -> posts.mutate(restored.id(), AUTHOR, mutation(deletedAgain.version()), "RESTORE"));
        assertThat(query.get(restored.id(), AUTHOR).status()).isEqualTo("DELETED");
    }

    @Test
    @DisplayName("Phân biệt quyền gỡ bài và khôi phục của tác giả")
    void authorCannotRestoreAModeratorRemovalAndModeratorCannotDeletePrivateDraft() {
        var draft = draft(category(null).id());
        assertError("ERR_POST_OWNER", () -> posts.mutate(draft.id(), MODERATOR, mutation(draft.version()), "DELETE"));
        var published = publish(draft.categoryId());
        var removed = posts.mutate(published.id(), MODERATOR, mutation(published.version()), "DELETE");
        assertError("ERR_POST_OWNER", () -> posts.mutate(removed.id(), AUTHOR, mutation(removed.version()), "RESTORE"));
        assertThat(posts.mutate(removed.id(), MODERATOR, mutation(removed.version()), "RESTORE").status()).isEqualTo("PUBLISHED");
    }

    @Test
    @DisplayName("Ghim tuân thủ giới hạn và được gỡ khi xóa bài")
    void featuringReplacesOldestAtCapacityProtectsHomeAndDeletionRevokesPins() {
        var category = category(null);
        var initialSettings = settings.get(ADMIN);
        settings.update(ADMIN, settingsRequest(initialSettings, 1, initialSettings.reportThreshold()));
        var first = publish(category.id());
        var second = publish(category.id());
        posts.feature(first.id(), MODERATOR, feature(first.version(), true, "category"));
        posts.feature(second.id(), MODERATOR, feature(second.version(), true, "category"));
        assertThat(query.featured(category.id())).extracting(value -> value.id()).containsExactly(second.id());
        var current = query.get(second.id(), MODERATOR);
        assertError("ERR_POST_SCOPE", () -> posts.feature(second.id(), MODERATOR, feature(current.version(), true, "home")));
        var pinned = posts.feature(second.id(), ADMIN, feature(current.version(), true, "home"));
        posts.mutate(second.id(), AUTHOR, mutation(pinned.version()), "DELETE");
        assertThat(query.featured(null)).isEmpty();
        assertThat(query.featured(category.id())).isEmpty();
        assertThat(number("SELECT count(*) FROM featured_posts WHERE revoked_at IS NULL")).isZero();
    }

}
