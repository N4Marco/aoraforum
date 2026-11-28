package com.n4marco.aoraforumbackend.modules.taxonomy.service;

import com.n4marco.aoraforumbackend.core.exception.BadRequestException;
import com.n4marco.aoraforumbackend.core.exception.ResourceNotFoundException;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.content.repository.PostRevisionRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.CategoryRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.CategoryResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.entity.CategoryEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.entity.TagEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.entity.TagGroupEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.enums.SortDirection;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.CategoryRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.TagGroupRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.TagRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TaxonomyService {

    private final CategoryRepository categories;
    private final TagRepository tags;
    private final TagGroupRepository tagGroups;
    private final PostRevisionRepository revisions;

    // Liệt kê chuyên mục.
    public List<CategoryResponse> categories() {
        return categories.findAllByOrderBySortOrderAsc().stream()
                .map(CategoryResponse::from)
                .toList();
    }

    // Liệt kê thẻ.
    public List<TagResponse> tags() {
        return tags.findAllByOrderByCreatedAtAscIdAsc().stream()
                .map(TagResponse::from)
                .toList();
    }

    // Kiểm chuyên mục dùng được.
    public void assertCategoryInteractive(UUID id) {
        if (!requireCategory(id).isInteractive()) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_CATEGORY_ARCHIVED",
                    "Chuyên mục hoặc chuyên mục cha đã được lưu trữ, không thể tương tác.");
        }
    }

    // Kiểm thẻ dùng được.
    public void assertTagInteractive(UUID id) {
        if (!requireTag(id).isInteractive()) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_TAG_ARCHIVED",
                    "Thẻ hoặc nhóm thẻ đã được lưu trữ, không thể gắn vào nội dung mới.");
        }
    }

    // Tạo hoặc sửa chuyên mục.
    @Transactional
    public CategoryResponse saveCategory(UUID id, CategoryRequest request) {
        boolean create = id == null;
        CategoryEntity entity = create ? CategoryEntity.create(UUID.randomUUID()) : requireCategory(id);
        CategoryEntity parent = validateParent(entity.getId(), request.parentId());
        List<CategoryEntity> siblings = categories.findByParentOrderBySortOrderAsc(parent);
        if (siblings.stream().anyMatch(sibling ->
                !sibling.getId().equals(entity.getId()) && sibling.getSortOrder() == request.sortOrder())) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_TAXONOMY_ORDER_CONFLICT",
                    "Thứ tự đã được sử dụng trong cùng chuyên mục cha.");
        }

        entity.update(request.name().trim(), request.slug(), request.description(), parent,
                request.status(), request.sortOrder());
        categories.saveAndFlush(entity);
        CategoryResponse response = CategoryResponse.from(entity);
        return response;
    }

    // Xóa chuyên mục chưa dùng.
    @Transactional
    public void deleteCategory(UUID id) {
        CategoryEntity entity = requireCategory(id);
        if (revisions.existsByCategoryId(id) || categories.existsByParent_Id(id)) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_CATEGORY_NOT_EMPTY",
                    "Chuyên mục còn được sử dụng. Hãy chuyển sang lưu trữ.");
        }
        categories.delete(entity);
        categories.flush();
    }

    // Đổi thứ tự chuyên mục.
    @Transactional
    public List<CategoryResponse> reorderCategory(UUID id, SortDirection direction) {
        CategoryEntity entity = requireCategory(id);
        List<CategoryEntity> siblings = categories.findByParentOrderBySortOrderAsc(entity.getParent());
        int index = siblings.indexOf(entity);
        int nextIndex = index + (direction == SortDirection.UP ? -1 : 1);
        if (nextIndex >= 0 && nextIndex < siblings.size()) {
            CategoryEntity neighbor = siblings.get(nextIndex);
            int previousOrder = entity.getSortOrder();
            entity.changeOrder(neighbor.getSortOrder());
            neighbor.changeOrder(previousOrder);
            categories.flush();
        }
        return categories();
    }

    // Tạo hoặc sửa thẻ.
    @Transactional
    public TagResponse saveTag(UUID id, TagRequest request) {
        boolean create = id == null;
        TagEntity entity = create ? TagEntity.create(UUID.randomUUID()) : requireTag(id);
        TagGroupEntity group = tagGroups.findById(request.groupId())
                .orElseThrow(() -> new ResourceNotFoundException("tagGroup", request.groupId().toString()));
        entity.update(request.name().trim(), request.slug(), request.status(), group);
        tags.saveAndFlush(entity);
        TagResponse response = TagResponse.from(entity);
        return response;
    }

    // Xóa thẻ chưa dùng.
    @Transactional
    public void deleteTag(UUID id) {
        TagEntity entity = requireTag(id);
        if (revisions.usesTag(id.toString())) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_TAG_IN_USE", "Thẻ đang được dùng. Hãy chuyển sang lưu trữ.");
        }
        tags.delete(entity);
        tags.flush();
    }

    // Tìm chuyên mục.
    private CategoryEntity requireCategory(UUID id) {
        return categories.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("category", id.toString()));
    }

    // Tìm thẻ.
    private TagEntity requireTag(UUID id) {
        return tags.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("tag", id.toString()));
    }

    // Kiểm chuyên mục cha.
    private CategoryEntity validateParent(UUID id, UUID parentId) {
        CategoryEntity selected = parentId == null ? null : requireCategory(parentId);
        Set<UUID> visited = new HashSet<>();
        for (CategoryEntity parent = selected; parent != null; parent = parent.getParent()) {
            if (parent.getId().equals(id) || !visited.add(parent.getId())) {
                throw new BadRequestException("Chuyên mục không được tạo chu trình.");
            }
        }
        return selected;
    }

}

