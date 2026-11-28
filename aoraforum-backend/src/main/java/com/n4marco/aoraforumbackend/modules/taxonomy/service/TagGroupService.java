package com.n4marco.aoraforumbackend.modules.taxonomy.service;

import com.n4marco.aoraforumbackend.core.exception.ResourceNotFoundException;
import com.n4marco.aoraforumbackend.modules.auth.exception.AuthException;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagGroupRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagGroupResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.entity.TagGroupEntity;
import com.n4marco.aoraforumbackend.modules.taxonomy.enums.SortDirection;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.TagGroupRepository;
import com.n4marco.aoraforumbackend.modules.taxonomy.repository.TagRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TagGroupService {

    private final TagGroupRepository groups;
    private final TagRepository tags;

    // Liệt kê nhóm thẻ.
    public List<TagGroupResponse> groups() {
        return groups.findAllByOrderBySortOrderAsc().stream()
                .map(TagGroupResponse::from)
                .toList();
    }

    // Tạo hoặc sửa nhóm thẻ.
    @Transactional
    public TagGroupResponse save(UUID id, TagGroupRequest request) {
        boolean create = id == null;
        TagGroupEntity entity = create ? TagGroupEntity.create(UUID.randomUUID()) : requireGroup(id);
        if (groups.findAllByOrderBySortOrderAsc().stream().anyMatch(group ->
                !group.getId().equals(entity.getId()) && group.getSortOrder() == request.sortOrder())) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_TAXONOMY_ORDER_CONFLICT",
                    "Thứ tự nhóm thẻ đã được sử dụng.");
        }
        entity.update(request.name().trim(), request.status(), request.sortOrder());
        groups.saveAndFlush(entity);
        return TagGroupResponse.from(entity);
    }

    // Đổi thứ tự nhóm.
    @Transactional
    public List<TagGroupResponse> reorder(UUID id, SortDirection direction) {
        TagGroupEntity entity = requireGroup(id);
        List<TagGroupEntity> ordered = groups.findAllByOrderBySortOrderAsc();
        int index = ordered.indexOf(entity);
        int nextIndex = index + (direction == SortDirection.UP ? -1 : 1);
        if (nextIndex >= 0 && nextIndex < ordered.size()) {
            TagGroupEntity neighbor = ordered.get(nextIndex);
            int previousOrder = entity.getSortOrder();
            entity.changeOrder(neighbor.getSortOrder());
            neighbor.changeOrder(previousOrder);
            groups.flush();
        }
        return groups();
    }

    // Xóa nhóm trống.
    @Transactional
    public void delete(UUID id) {
        TagGroupEntity entity = requireGroup(id);
        if (tags.existsByGroup_Id(id)) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_TAG_GROUP_NOT_EMPTY",
                    "Hãy chuyển hoặc xóa các thẻ trong nhóm trước khi xóa nhóm.");
        }
        groups.delete(entity);
        groups.flush();
    }

    // Tìm nhóm thẻ.
    private TagGroupEntity requireGroup(UUID id) {
        return groups.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("tagGroup", id.toString()));
    }

}
