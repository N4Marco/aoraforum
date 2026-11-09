package com.n4marco.aoraforumbackend.modules.taxonomy.service;

import com.n4marco.aoraforumbackend.core.entity.AuditLog;
import com.n4marco.aoraforumbackend.core.exceptions.ResourceNotFoundException;
import com.n4marco.aoraforumbackend.core.repository.AuditLogRepository;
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
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TagGroupService {

    private final TagGroupRepository groups;
    private final TagRepository tags;
    private final AuditLogRepository audits;

    public List<TagGroupResponse> groups() {
        return groups.findAllByOrderBySortOrderAsc().stream()
                .map(TagGroupResponse::from)
                .toList();
    }

    @Transactional
    public TagGroupResponse save(UUID id, TagGroupRequest request, UUID actor) {
        boolean create = id == null;
        TagGroupEntity entity = create ? TagGroupEntity.create(UUID.randomUUID()) : requireGroup(id);
        if (groups.findAllByOrderBySortOrderAsc().stream().anyMatch(group ->
                !group.getId().equals(entity.getId()) && group.getSortOrder() == request.sortOrder())) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_TAXONOMY_ORDER_CONFLICT",
                    "Thứ tự nhóm thẻ đã được sử dụng.");
        }
        Map<String, Object> before = create ? null : snapshot(entity);
        entity.update(request.name().trim(), request.status(), request.sortOrder());
        groups.saveAndFlush(entity);
        audit(actor, create ? "tag-group:create" : "tag-group:update", entity, before, snapshot(entity));
        return TagGroupResponse.from(entity);
    }

    @Transactional
    public List<TagGroupResponse> reorder(UUID id, SortDirection direction, UUID actor) {
        TagGroupEntity entity = requireGroup(id);
        List<TagGroupEntity> ordered = groups.findAllByOrderBySortOrderAsc();
        int index = ordered.indexOf(entity);
        int nextIndex = index + (direction == SortDirection.UP ? -1 : 1);
        if (nextIndex >= 0 && nextIndex < ordered.size()) {
            TagGroupEntity neighbor = ordered.get(nextIndex);
            Map<String, Object> before = snapshot(entity);
            Map<String, Object> neighborBefore = snapshot(neighbor);
            int previousOrder = entity.getSortOrder();
            entity.changeOrder(neighbor.getSortOrder());
            neighbor.changeOrder(previousOrder);
            groups.flush();
            audit(actor, "tag-group:reorder", entity, before, snapshot(entity));
            audit(actor, "tag-group:reorder", neighbor, neighborBefore, snapshot(neighbor));
        }
        return groups();
    }

    @Transactional
    public void delete(UUID id, UUID actor) {
        TagGroupEntity entity = requireGroup(id);
        if (tags.existsByGroup_Id(id)) {
            throw new AuthException(HttpStatus.CONFLICT, "ERR_TAG_GROUP_NOT_EMPTY",
                    "Hãy chuyển hoặc xóa các thẻ trong nhóm trước khi xóa nhóm.");
        }
        Map<String, Object> before = snapshot(entity);
        groups.delete(entity);
        groups.flush();
        audit(actor, "tag-group:delete", entity, before, Map.of("deleted", true));
    }

    private TagGroupEntity requireGroup(UUID id) {
        return groups.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("tagGroup", id.toString()));
    }

    private Map<String, Object> snapshot(TagGroupEntity group) {
        return Map.of(
                "id", group.getId().toString(),
                "name", group.getName(),
                "status", group.getStatus().name(),
                "sortOrder", group.getSortOrder()
        );
    }

    private void audit(UUID actor, String action, TagGroupEntity group,
                       Map<String, Object> before, Map<String, Object> after) {
        audits.save(AuditLog.create(actor, action, "TAG_GROUP", group.getId(), before, after));
    }
}
