package com.n4marco.aoraforumbackend.modules.taxonomy.controller;

import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.ReorderTaxonomyRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagGroupRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagGroupResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.service.TagGroupService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/tag-groups")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminTagGroupController {

    private final TagGroupService service;

    @GetMapping
    public List<TagGroupResponse> groups() {
        return service.groups();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TagGroupResponse create(@Valid @RequestBody TagGroupRequest request,
                                   @AuthenticationPrincipal AuthPrincipal actor) {
        return service.save(null, request, actor.userId());
    }

    @PutMapping("/{id}")
    public TagGroupResponse update(@PathVariable UUID id, @Valid @RequestBody TagGroupRequest request,
                                   @AuthenticationPrincipal AuthPrincipal actor) {
        return service.save(id, request, actor.userId());
    }

    @PostMapping("/{id}/order")
    public List<TagGroupResponse> reorder(@PathVariable UUID id,
                                          @Valid @RequestBody ReorderTaxonomyRequest request,
                                          @AuthenticationPrincipal AuthPrincipal actor) {
        return service.reorder(id, request.direction(), actor.userId());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id, @AuthenticationPrincipal AuthPrincipal actor) {
        service.delete(id, actor.userId());
    }
}
