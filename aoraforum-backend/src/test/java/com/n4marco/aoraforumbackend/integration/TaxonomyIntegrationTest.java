package com.n4marco.aoraforumbackend.integration;

import com.n4marco.aoraforumbackend.core.exception.BadRequestException;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.CategoryRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagGroupRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TransferCategoryRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.enums.SortDirection;
import com.n4marco.aoraforumbackend.modules.taxonomy.enums.TaxonomyStatus;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TaxonomyIntegrationTest extends BusinessIntegrationSupport {

    @Test
    @DisplayName("Vòng đời chuyên mục giữ thứ tự và audit")
    void categoryLifecycleMaintainsSiblingOrderAndAuditsCommittedChanges() {
        var first = category(null);
        var second = category(null);
        taxonomy.reorderCategory(second.id(), SortDirection.UP, ADMIN);
        assertThat(categoryRow(second.id()).sortOrder()).isEqualTo(first.sortOrder());
        assertThat(categoryRow(first.id()).sortOrder()).isEqualTo(second.sortOrder());

        var parent = category(null);
        var child = taxonomy.saveCategory(null, new CategoryRequest("Child", "child", "Description", parent.id(), TaxonomyStatus.ACTIVE, 0), ADMIN);
        assertThatThrownBy(() -> taxonomy.saveCategory(null,
                new CategoryRequest("Conflict", "conflict", null, parent.id(), TaxonomyStatus.ACTIVE, 0), ADMIN))
                .isInstanceOfSatisfying(AuthException.class, error -> assertThat(error.getErrorCode()).isEqualTo("ERR_TAXONOMY_ORDER_CONFLICT"));
        var updated = taxonomy.saveCategory(child.id(), new CategoryRequest(" Updated ", "child", "Updated description", parent.id(), TaxonomyStatus.ACTIVE, 0), ADMIN);
        assertThat(updated.name()).isEqualTo("Updated");
        taxonomy.deleteCategory(child.id(), ADMIN);
        assertThat(number("SELECT count(*) FROM categories WHERE id = ?", child.id())).isZero();
        assertThat(number("SELECT count(*) FROM audit_logs WHERE action = 'category:reorder'")).isEqualTo(2);
        assertThat(number("SELECT count(*) FROM audit_logs WHERE action = 'category:delete' AND target_id = ?", child.id())).isEqualTo(1);
    }

    @Test
    @DisplayName("Chặn chu trình và giữ nguyên cây chuyên mục")
    void categoryCycleIsRejectedWithoutChangingExistingHierarchy() {
        var parent = category(null);
        var child = category(parent.id());
        var before = counts();
        assertThatThrownBy(() -> taxonomy.saveCategory(parent.id(), new CategoryRequest(parent.name(), parent.slug(), null,
                child.id(), TaxonomyStatus.ACTIVE, parent.sortOrder()), ADMIN)).isInstanceOf(BadRequestException.class);
        assertThat(categoryRow(parent.id()).parentId()).isNull();
        assertThat(categoryRow(child.id()).parentId()).isEqualTo(parent.id());
        assertThat(counts()).isEqualTo(before);
    }

    @Test
    @DisplayName("Lưu trữ và kích hoạt nhánh điều khiển quyền đăng")
    void archivingAncestorBlocksNewPostsAndReactivationRestoresPosting() {
        var parent = category(null);
        var child = category(parent.id());
        archive(parent, TaxonomyStatus.ARCHIVED);
        UUID id = UUID.randomUUID();
        assertError("ERR_CATEGORY_ARCHIVED", () -> posts.write(id, AUTHOR, write(0, child.id(), "Draft"), false));
        assertThat(number("SELECT count(*) FROM posts")).isZero();
        archive(parent, TaxonomyStatus.ACTIVE);
        assertThat(posts.write(id, AUTHOR, write(0, child.id(), "Draft"), false).status()).isEqualTo("DRAFT");
    }

    @Test
    @DisplayName("Thẻ và nhóm tuân thủ trạng thái lưu trữ")
    void tagAndGroupLifecyclePreventsDeletingPopulatedGroupsAndHonorsArchive() {
        var first = groups.save(null, new TagGroupRequest("First", TaxonomyStatus.ACTIVE, 0), ADMIN);
        var second = groups.save(null, new TagGroupRequest("Second", TaxonomyStatus.ACTIVE, 1), ADMIN);
        groups.reorder(second.id(), SortDirection.UP, ADMIN);
        assertThat(groups.groups().get(0).id()).isEqualTo(second.id());
        var tag = taxonomy.saveTag(null, new TagRequest("Tag", "tag", TaxonomyStatus.ACTIVE, first.id()), ADMIN);
        assertError("ERR_TAG_GROUP_NOT_EMPTY", () -> groups.delete(first.id(), ADMIN));
        groups.save(first.id(), new TagGroupRequest("Archived", TaxonomyStatus.ARCHIVED, 1), ADMIN);
        assertError("ERR_TAG_ARCHIVED", () -> taxonomy.assertTagInteractive(tag.id()));
        var moved = taxonomy.saveTag(tag.id(), new TagRequest("Moved", "tag", TaxonomyStatus.ACTIVE, second.id()), ADMIN);
        assertThat(moved.interactive()).isTrue();
        groups.delete(first.id(), ADMIN);
        taxonomy.deleteTag(tag.id(), ADMIN);
        groups.delete(second.id(), ADMIN);
        assertThat(groups.groups()).isEmpty();
        assertThat(taxonomy.tags()).isEmpty();
    }

    @Test
    @DisplayName("Thẻ lưu trữ không tạo bài dở dang")
    void archivedTagCannotBeAttachedAndRejectedSubmitLeavesNoPartialPost() {
        var category = category(null);
        var group = groups.save(null, new TagGroupRequest("Group", TaxonomyStatus.ACTIVE, 0), ADMIN);
        var tag = taxonomy.saveTag(null, new TagRequest("Tag", "tag", TaxonomyStatus.ARCHIVED, group.id()), ADMIN);
        var before = counts();
        assertError("ERR_TAG_ARCHIVED", () -> posts.write(UUID.randomUUID(), AUTHOR,
                write(UUID.randomUUID(), 0, category.id(), "Title", List.of(tag.id()), false), true));
        assertThat(number("SELECT count(*) FROM posts")).isZero();
        assertThat(counts()).isEqualTo(before);
    }

    @Test
    @DisplayName("Chuyển bài và nhánh con rồi xóa nguồn")
    void transferMovesPostsAndChildrenBeforeTheOccupiedCategoryCanBeDeleted() {
        var source = category(null);
        var target = category(null);
        var child = category(source.id());
        var existingChild = category(target.id());
        var draft = draft(source.id());
        assertError("ERR_CATEGORY_NOT_EMPTY", () -> taxonomy.deleteCategory(source.id(), ADMIN));
        assertError("ERR_CATEGORY_TRANSFER_TARGET_REQUIRED", () -> taxonomy.transferCategory(source.id(),
                new TransferCategoryRequest(true, null, false, null), ADMIN));

        var moved = taxonomy.transferCategory(source.id(), new TransferCategoryRequest(true, target.id(), true, target.id()), ADMIN);

        assertThat(moved.postsMoved()).isEqualTo(1);
        assertThat(moved.categoriesMoved()).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT category_id FROM posts WHERE id = ?", UUID.class, draft.id())).isEqualTo(target.id());
        assertThat(categoryRow(child.id()).parentId()).isEqualTo(target.id());
        assertThat(categoryRow(child.id()).sortOrder()).isGreaterThan(existingChild.sortOrder());
        taxonomy.deleteCategory(source.id(), ADMIN);
        assertThat(number("SELECT count(*) FROM categories WHERE id = ?", source.id())).isZero();
    }

}
