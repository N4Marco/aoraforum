package com.n4marco.aoraforumbackend.modules.taxonomy.service;

import com.n4marco.aoraforumbackend.core.entity.AuditLog;
import com.n4marco.aoraforumbackend.core.repository.AuditLogRepository;
import com.n4marco.aoraforumbackend.core.exceptions.BadRequestException;
import com.n4marco.aoraforumbackend.core.exceptions.ResourceNotFoundException;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.content.repository.PostCategoryAssignmentRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.CategoryRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.CategoryResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TransferCategoryRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TransferCategoryResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.entity.CategoryEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.entity.TagEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.enums.SortDirection;
import com.n4marco.aoraforumbackend.modules.taxonomy.enums.TaxonomyStatus;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.CategoryRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.TagRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TaxonomyService {

    private final CategoryRepository categories;
    private final TagRepository tags;
    private final AuditLogRepository audits;
    private final PostCategoryAssignmentRepository posts;

    public List<CategoryResponse> categories() {
        return categories.findAllByOrderBySortOrderAsc().stream()
                .map(CategoryResponse::from)
                .toList();
    }

    public List<TagResponse> tags() {
        return tags.findAllByOrderBySortOrderAsc().stream()
                .map(TagResponse::from)
                .toList();
    }

    public void assertCategoryInteractive(UUID id) {
        if (!requireCategory(id).isInteractive()) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_CATEGORY_ARCHIVED",
                    "Chuyên mục hoặc chuyên mục cha đã được lưu trữ, không thể tương tác.");
        }
    }

    public void assertTagInteractive(UUID id) {
        if (requireTag(id).getStatus() == TaxonomyStatus.ARCHIVED) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_TAG_ARCHIVED",
                    "Thẻ đã được lưu trữ, không thể gắn vào nội dung mới.");
        }
    }

    @Transactional
    public CategoryResponse saveCategory(UUID id, CategoryRequest request, UUID actor) {
        boolean create = id == null;
        CategoryEntity entity = create ? CategoryEntity.create(UUID.randomUUID()) : requireCategory(id);
        CategoryEntity parent = validateParent(entity.getId(), request.parentId());
        List<CategoryEntity> siblings = categories.findByParentOrderBySortOrderAsc(parent);
        if (siblings.stream().anyMatch(sibling ->
                !sibling.getId().equals(entity.getId()) && sibling.getSortOrder() == request.sortOrder())) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_TAXONOMY_ORDER_CONFLICT",
                    "Thứ tự đã được sử dụng trong cùng chuyên mục cha.");
        }

        Map<String, Object> before = create ? null : snapshot(CategoryResponse.from(entity));
        entity.update(request.name().trim(), request.slug(), request.description(), parent,
                request.status(), request.sortOrder());
        categories.saveAndFlush(entity);
        CategoryResponse response = CategoryResponse.from(entity);
        audit(actor, create ? "category:create" : "category:update", "CATEGORY",
                entity.getId(), before, snapshot(response));
        return response;
    }

    @Transactional
    public TransferCategoryResponse transferCategory(UUID id, TransferCategoryRequest request, UUID actor) {
        CategoryEntity source = requireCategory(id);
        if (!request.movePosts() && !request.moveChildren()) {
            throw new BadRequestException("Hãy chọn dữ liệu cần chuyển.");
        }
        int postsMoved = 0;
        int categoriesMoved = 0;

        if (request.movePosts()) {
            if (request.targetCategoryId() == null) {
                if (posts.existsByCategoryId(id)) {
                    throw new AuthException(HttpStatus.CONFLICT, "ERR_CATEGORY_TRANSFER_TARGET_REQUIRED",
                            "Hãy chọn chuyên mục đích để chuyển bài viết.");
                }
            } else {
                if (id.equals(request.targetCategoryId())) {
                    throw new BadRequestException("Chuyên mục đích phải khác chuyên mục nguồn.");
                }
                CategoryEntity target = requireCategory(request.targetCategoryId());
                postsMoved = posts.transfer(id, target.getId());
            }
        }

        if (request.moveChildren()) {
            CategoryEntity newParent = validateParent(id, request.childrenParentId());
            List<CategoryEntity> siblings = categories.findByParentOrderBySortOrderAsc(newParent);
            List<CategoryEntity> children = categories.findByParentOrderBySortOrderAsc(source);
            int nextOrder = siblings.stream().mapToInt(CategoryEntity::getSortOrder).max().orElse(-1);
            for (CategoryEntity child : children) {
                if (nextOrder == Integer.MAX_VALUE) {
                    throw new BadRequestException("Thứ tự đã vượt giới hạn cho phép.");
                }
                child.moveTo(newParent);
                child.changeOrder(++nextOrder);
            }
            categoriesMoved = children.size();
            categories.flush();
        }

        Map<String, Object> details = new LinkedHashMap<>();
        details.put("postsMoved", postsMoved);
        details.put("categoriesMoved", categoriesMoved);
        details.put("targetCategoryId", request.targetCategoryId());
        details.put("childrenParentId", request.childrenParentId());
        audit(actor, "category:transfer", "CATEGORY", id, snapshot(CategoryResponse.from(source)), details);
        return new TransferCategoryResponse(postsMoved, categoriesMoved);
    }

    @Transactional
    public void deleteCategory(UUID id, UUID actor) {
        CategoryEntity entity = requireCategory(id);
        if (posts.existsByCategoryId(id) || categories.existsByParent_Id(id)) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_CATEGORY_NOT_EMPTY",
                    "Hãy dùng Chuyển để chuyển bài viết và chuyên mục con trước khi xóa.");
        }
        Map<String, Object> before = snapshot(CategoryResponse.from(entity));
        categories.delete(entity);
        categories.flush();
        audit(actor, "category:delete", "CATEGORY", id, before, Map.of("deleted", true));
    }

    @Transactional
    public List<CategoryResponse> reorderCategory(UUID id, SortDirection direction, UUID actor) {
        CategoryEntity entity = requireCategory(id);
        List<CategoryEntity> siblings = categories.findByParentOrderBySortOrderAsc(entity.getParent());
        int index = siblings.indexOf(entity);
        int nextIndex = index + (direction == SortDirection.UP ? -1 : 1);
        if (nextIndex >= 0 && nextIndex < siblings.size()) {
            CategoryEntity neighbor = siblings.get(nextIndex);
            Map<String, Object> before = snapshot(CategoryResponse.from(entity));
            Map<String, Object> neighborBefore = snapshot(CategoryResponse.from(neighbor));
            int previousOrder = entity.getSortOrder();
            entity.changeOrder(neighbor.getSortOrder());
            neighbor.changeOrder(previousOrder);
            categories.flush();
            audit(actor, "category:reorder", "CATEGORY", id, before, snapshot(CategoryResponse.from(entity)));
            audit(actor, "category:reorder", "CATEGORY", neighbor.getId(), neighborBefore,
                    snapshot(CategoryResponse.from(neighbor)));
        }
        return categories();
    }

    @Transactional
    public TagResponse saveTag(UUID id, TagRequest request, UUID actor) {
        boolean create = id == null;
        TagEntity entity = create ? TagEntity.create(UUID.randomUUID()) : requireTag(id);
        if (tags.findAllByOrderBySortOrderAsc().stream().anyMatch(sibling ->
                !sibling.getId().equals(entity.getId()) && sibling.getSortOrder() == request.sortOrder())) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_TAXONOMY_ORDER_CONFLICT",
                    "Thứ tự thẻ đã được sử dụng.");
        }
        Map<String, Object> before = create ? null : snapshot(TagResponse.from(entity));
        entity.update(request.name().trim(), request.slug(), request.status(), request.sortOrder());
        tags.saveAndFlush(entity);
        TagResponse response = TagResponse.from(entity);
        audit(actor, create ? "tag:create" : "tag:update", "TAG", entity.getId(), before, snapshot(response));
        return response;
    }

    @Transactional
    public List<TagResponse> reorderTag(UUID id, SortDirection direction, UUID actor) {
        TagEntity entity = requireTag(id);
        List<TagEntity> siblings = tags.findAllByOrderBySortOrderAsc();
        int index = siblings.indexOf(entity);
        int nextIndex = index + (direction == SortDirection.UP ? -1 : 1);
        if (nextIndex >= 0 && nextIndex < siblings.size()) {
            TagEntity neighbor = siblings.get(nextIndex);
            Map<String, Object> before = snapshot(TagResponse.from(entity));
            Map<String, Object> neighborBefore = snapshot(TagResponse.from(neighbor));
            int previousOrder = entity.getSortOrder();
            entity.changeOrder(neighbor.getSortOrder());
            neighbor.changeOrder(previousOrder);
            tags.flush();
            audit(actor, "tag:reorder", "TAG", id, before, snapshot(TagResponse.from(entity)));
            audit(actor, "tag:reorder", "TAG", neighbor.getId(), neighborBefore, snapshot(TagResponse.from(neighbor)));
        }
        return tags();
    }

    @Transactional
    public void deleteTag(UUID id, UUID actor) {
        TagEntity entity = requireTag(id);
        Map<String, Object> before = snapshot(TagResponse.from(entity));
        tags.delete(entity);
        tags.flush();
        audit(actor, "tag:delete", "TAG", id, before, Map.of("deleted", true));
    }

    private CategoryEntity requireCategory(UUID id) {
        return categories.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("category", id.toString()));
    }

    private TagEntity requireTag(UUID id) {
        return tags.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("tag", id.toString()));
    }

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

    private Map<String, Object> snapshot(CategoryResponse value) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", value.id().toString());
        result.put("parentId", value.parentId() == null ? null : value.parentId().toString());
        result.put("name", value.name());
        result.put("slug", value.slug());
        result.put("description", value.description());
        result.put("status", value.status().name());
        result.put("sortOrder", value.sortOrder());
        result.put("interactive", value.interactive());
        return result;
    }

    private Map<String, Object> snapshot(TagResponse value) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", value.id().toString());
        result.put("name", value.name());
        result.put("slug", value.slug());
        result.put("status", value.status().name());
        result.put("sortOrder", value.sortOrder());
        return result;
    }

    private void audit(UUID actor, String action, String type, UUID id,
                       Map<String, Object> before, Map<String, Object> after) {
        audits.save(AuditLog.create(actor, action, type, id, before, after));
    }
}

