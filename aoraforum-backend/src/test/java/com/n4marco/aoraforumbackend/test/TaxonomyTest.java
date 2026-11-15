package com.n4marco.aoraforumbackend.test;

import com.n4marco.aoraforumbackend.core.exception.BadRequestException;
import com.n4marco.aoraforumbackend.core.repository.AuditLogRepository;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.CategoryRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagGroupRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TransferCategoryRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.entity.CategoryEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.entity.TagEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.entity.TagGroupEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.enums.SortDirection;
import com.n4marco.aoraforumbackend.modules.taxonomy.enums.TaxonomyStatus;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.CategoryRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.TagGroupRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.TagRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.service.TagGroupService;
import com.n4marco.aoraforumbackend.modules.taxonomy.service.TaxonomyService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TaxonomyTest {
    private final UUID taxActor = UUID.fromString("00000000-0000-4000-8000-000000000001");

    @Mock private CategoryRepository taxCategories;
    @Mock private TagRepository taxTags;
    @Mock private TagGroupRepository taxGroups;
    @Mock private AuditLogRepository taxAudits;
    @Mock private PostRepository taxPosts;
    private TaxonomyService taxService;
    private TagGroupService taxGroupService;

    @BeforeEach
    void setUp() {
        taxService = new TaxonomyService(taxCategories, taxTags, taxGroups, taxAudits, taxPosts);
        taxGroupService = new TagGroupService(taxGroups, taxTags, taxAudits);
    }

    @Test
    @DisplayName("Cha lưu trữ chặn đăng bài ở nhánh con")
    void taxArchivedAncestorPreventsPostingInAnActiveDescendant() {
        CategoryEntity parent = taxCategory(null, 0);
        parent.update("Archived", "archived", null, null, TaxonomyStatus.ARCHIVED, 0);
        CategoryEntity child = taxCategory(parent, 0);
        when(taxCategories.findById(child.getId())).thenReturn(Optional.of(child));

        assertThatThrownBy(() -> taxService.assertCategoryInteractive(child.getId()))
                .isInstanceOfSatisfying(AuthException.class, failure -> {
                    assertThat(failure.getStatus()).isEqualTo(HttpStatus.CONFLICT);
                    assertThat(failure.getErrorCode()).isEqualTo("ERR_CATEGORY_ARCHIVED");
                });
        verifyNoInteractions(taxPosts, taxAudits);
    }

    @Test
    @DisplayName("Nhóm lưu trữ chặn sử dụng thẻ")
    void taxArchivedTagGroupMakesItsActiveTagsUnavailable() {
        TagGroupEntity group = taxGroup(0);
        group.update("Archived", TaxonomyStatus.ARCHIVED, 0);
        TagEntity tag = TagEntity.create(UUID.randomUUID());
        tag.update("Tag", "tag", TaxonomyStatus.ACTIVE, group);
        when(taxTags.findById(tag.getId())).thenReturn(Optional.of(tag));

        assertThatThrownBy(() -> taxService.assertTagInteractive(tag.getId()))
                .isInstanceOfSatisfying(AuthException.class,
                        failure -> assertThat(failure.getErrorCode()).isEqualTo("ERR_TAG_ARCHIVED"));
    }

    @Test
    @DisplayName("Không đặt cha tạo chu trình chuyên mục")
    void taxCategoryCannotBecomeItsOwnParentOrMoveUnderADescendant() {
        CategoryEntity parent = taxCategory(null, 0);
        CategoryEntity child = taxCategory(parent, 0);
        when(taxCategories.findById(parent.getId())).thenReturn(Optional.of(parent));
        when(taxCategories.findById(child.getId())).thenReturn(Optional.of(child));

        assertThatThrownBy(() -> taxService.saveCategory(parent.getId(),
                taxCategoryRequest(parent.getId(), 0), taxActor)).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> taxService.saveCategory(parent.getId(),
                taxCategoryRequest(child.getId(), 0), taxActor)).isInstanceOf(BadRequestException.class);
        assertThat(parent.getParent()).isNull();
        verify(taxCategories, never()).saveAndFlush(any());
        verifyNoInteractions(taxAudits);
    }

    @Test
    @DisplayName("Từ chối yêu cầu tạo có thứ tự trùng trong cùng chuyên mục cha")
    void taxSiblingOrderConflictDoesNotSaveOrAuditANewCategory() {
        CategoryEntity existing = taxCategory(null, 2);
        when(taxCategories.findByParentOrderBySortOrderAsc(null)).thenReturn(List.of(existing));

        assertThatThrownBy(() -> taxService.saveCategory(null, taxCategoryRequest(null, 2), taxActor))
                .isInstanceOfSatisfying(AuthException.class,
                        failure -> assertThat(failure.getErrorCode()).isEqualTo("ERR_TAXONOMY_ORDER_CONFLICT"));
        verify(taxCategories, never()).saveAndFlush(any());
        verifyNoInteractions(taxAudits);
    }

    @Test
    @DisplayName("Đổi tên giữ thứ tự và bỏ khoảng trắng thừa")
    void taxCategoryKeepsItsOwnOrderWhenRenamedAndTrimsTheName() {
        CategoryEntity category = taxCategory(null, 2);
        when(taxCategories.findById(category.getId())).thenReturn(Optional.of(category));
        when(taxCategories.findByParentOrderBySortOrderAsc(null)).thenReturn(List.of(category));

        var saved = taxService.saveCategory(category.getId(), taxCategoryRequest(null, 2), taxActor);

        assertThat(saved.name()).isEqualTo("Updated category");
        assertThat(saved.sortOrder()).isEqualTo(2);
        verify(taxCategories).saveAndFlush(category);
        verify(taxAudits).save(any());
    }

    @Test
    @DisplayName("Không xóa chuyên mục còn bài hoặc nhánh con")
    void taxNonemptyCategoryCannotBeDeletedWhetherItContainsPostsOrChildren() {
        CategoryEntity category = taxCategory(null, 0);
        when(taxCategories.findById(category.getId())).thenReturn(Optional.of(category));
        when(taxPosts.existsByCategoryId(category.getId())).thenReturn(true, false);
        when(taxCategories.existsByParent_Id(category.getId())).thenReturn(true);

        for (int attempt = 0; attempt < 2; attempt++) {
            assertThatThrownBy(() -> taxService.deleteCategory(category.getId(), taxActor))
                    .isInstanceOfSatisfying(AuthException.class,
                            failure -> assertThat(failure.getErrorCode()).isEqualTo("ERR_CATEGORY_NOT_EMPTY"));
        }
        verify(taxCategories, never()).delete(any());
        verify(taxCategories, never()).flush();
        verifyNoInteractions(taxAudits);
    }

    @Test
    @DisplayName("Chuyển dữ liệu phải chọn nội dung và đích")
    void taxTransferRequiresASelectionAndADestinationForExistingPosts() {
        CategoryEntity category = taxCategory(null, 0);
        when(taxCategories.findById(category.getId())).thenReturn(Optional.of(category));
        when(taxPosts.existsByCategoryId(category.getId())).thenReturn(true);

        assertThatThrownBy(() -> taxService.transferCategory(category.getId(),
                new TransferCategoryRequest(false, null, false, null), taxActor))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> taxService.transferCategory(category.getId(),
                new TransferCategoryRequest(true, null, false, null), taxActor))
                .isInstanceOfSatisfying(AuthException.class,
                        failure -> assertThat(failure.getErrorCode()).isEqualTo("ERR_CATEGORY_TRANSFER_TARGET_REQUIRED"));
        verify(taxPosts, never()).transfer(any(), any());
        verifyNoInteractions(taxAudits);
    }

    @Test
    @DisplayName("Không chuyển bài về chính chuyên mục nguồn")
    void taxTransferCannotMovePostsBackIntoTheSourceCategory() {
        CategoryEntity category = taxCategory(null, 0);
        when(taxCategories.findById(category.getId())).thenReturn(Optional.of(category));

        assertThatThrownBy(() -> taxService.transferCategory(category.getId(),
                new TransferCategoryRequest(true, category.getId(), false, null), taxActor))
                .isInstanceOf(BadRequestException.class);
        verify(taxPosts, never()).transfer(any(), any());
        verifyNoInteractions(taxAudits);
    }

    @Test
    @DisplayName("Chuyển nhánh con nối tiếp thứ tự tại đích")
    void taxMovingChildrenAppendsTheirOrderAfterTheDestinationSiblings() {
        CategoryEntity source = taxCategory(null, 0);
        CategoryEntity destination = taxCategory(null, 1);
        CategoryEntity existing = taxCategory(destination, 4);
        CategoryEntity first = taxCategory(source, 0);
        CategoryEntity second = taxCategory(source, 3);
        when(taxCategories.findById(source.getId())).thenReturn(Optional.of(source));
        when(taxCategories.findById(destination.getId())).thenReturn(Optional.of(destination));
        when(taxCategories.findByParentOrderBySortOrderAsc(destination)).thenReturn(List.of(existing));
        when(taxCategories.findByParentOrderBySortOrderAsc(source)).thenReturn(List.of(first, second));

        var result = taxService.transferCategory(source.getId(),
                new TransferCategoryRequest(false, null, true, destination.getId()), taxActor);

        assertThat(result.postsMoved()).isZero();
        assertThat(result.categoriesMoved()).isEqualTo(2);
        assertThat(first.getParent()).isSameAs(destination);
        assertThat(second.getParent()).isSameAs(destination);
        assertThat(first.getSortOrder()).isEqualTo(5);
        assertThat(second.getSortOrder()).isEqualTo(6);
        assertThat(existing.getSortOrder()).isEqualTo(4);
        verify(taxCategories).flush();
        verify(taxAudits).save(any());
    }

    @Test
    @DisplayName("Đổi thứ tự hai chuyên mục và ghi audit")
    void taxReorderingACategorySwapsItsSiblingAndAuditsBothChanges() {
        CategoryEntity first = taxCategory(null, 2);
        CategoryEntity second = taxCategory(null, 9);
        when(taxCategories.findById(second.getId())).thenReturn(Optional.of(second));
        when(taxCategories.findByParentOrderBySortOrderAsc(null)).thenReturn(List.of(first, second));
        when(taxCategories.findAllByOrderBySortOrderAsc()).thenReturn(List.of(second, first));

        var result = taxService.reorderCategory(second.getId(), SortDirection.UP, taxActor);

        assertThat(first.getSortOrder()).isEqualTo(9);
        assertThat(second.getSortOrder()).isEqualTo(2);
        assertThat(result).extracting(value -> value.id()).containsExactly(second.getId(), first.getId());
        verify(taxCategories).flush();
        verify(taxAudits, times(2)).save(any());
    }

    @Test
    @DisplayName("Nhóm thẻ không được trùng thứ tự")
    void taxTagGroupsCannotShareTheSameOrder() {
        when(taxGroups.findAllByOrderBySortOrderAsc()).thenReturn(List.of(taxGroup(2)));

        assertThatThrownBy(() -> taxGroupService.save(null,
                new TagGroupRequest("New group", TaxonomyStatus.ACTIVE, 2), taxActor))
                .isInstanceOfSatisfying(AuthException.class,
                        failure -> assertThat(failure.getErrorCode()).isEqualTo("ERR_TAXONOMY_ORDER_CONFLICT"));
        verify(taxGroups, never()).saveAndFlush(any());
        verifyNoInteractions(taxAudits);
    }

    @Test
    @DisplayName("Đổi tên nhóm thẻ giữ thứ tự cũ")
    void taxTagGroupMayKeepItsOrderWhenRenamed() {
        TagGroupEntity group = taxGroup(2);
        when(taxGroups.findById(group.getId())).thenReturn(Optional.of(group));
        when(taxGroups.findAllByOrderBySortOrderAsc()).thenReturn(List.of(group));

        var result = taxGroupService.save(group.getId(),
                new TagGroupRequest("  Renamed group  ", TaxonomyStatus.ARCHIVED, 2), taxActor);

        assertThat(result.name()).isEqualTo("Renamed group");
        assertThat(result.status()).isEqualTo(TaxonomyStatus.ARCHIVED);
        assertThat(result.sortOrder()).isEqualTo(2);
        verify(taxGroups).saveAndFlush(group);
        verify(taxAudits).save(any());
    }

    @Test
    @DisplayName("Không xóa nhóm còn thẻ")
    void taxTagGroupContainingTagsCannotBeDeleted() {
        TagGroupEntity group = taxGroup(0);
        when(taxGroups.findById(group.getId())).thenReturn(Optional.of(group));
        when(taxTags.existsByGroup_Id(group.getId())).thenReturn(true);

        assertThatThrownBy(() -> taxGroupService.delete(group.getId(), taxActor))
                .isInstanceOfSatisfying(AuthException.class,
                        failure -> assertThat(failure.getErrorCode()).isEqualTo("ERR_TAG_GROUP_NOT_EMPTY"));
        verify(taxGroups, never()).delete(any());
        verify(taxGroups, never()).flush();
        verifyNoInteractions(taxAudits);
    }

    private CategoryEntity taxCategory(CategoryEntity parent, int order) {
        CategoryEntity category = CategoryEntity.create(UUID.randomUUID());
        category.update("Category", "category-" + category.getId(), null, parent, TaxonomyStatus.ACTIVE, order);
        return category;
    }

    private CategoryRequest taxCategoryRequest(UUID parent, int order) {
        return new CategoryRequest("  Updated category  ", "updated-category", null,
                parent, TaxonomyStatus.ACTIVE, order);
    }

    private TagGroupEntity taxGroup(int order) {
        TagGroupEntity group = TagGroupEntity.create(UUID.randomUUID());
        group.update("Group", TaxonomyStatus.ACTIVE, order);
        return group;
    }
}
