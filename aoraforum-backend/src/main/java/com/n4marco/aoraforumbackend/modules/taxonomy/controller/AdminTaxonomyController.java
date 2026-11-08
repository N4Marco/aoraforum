package com.n4marco.aoraforumbackend.modules.taxonomy.controller;

import com.n4marco.aoraforumbackend.core.security.AuthPrincipal;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.CategoryResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.CategoryRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TransferCategoryRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TransferCategoryResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.ReorderTaxonomyRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.service.TaxonomyService;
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
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminTaxonomyController {
    private final TaxonomyService service;

    @GetMapping("/categories")
    public List<CategoryResponse> categories() {
        return service.categories();
    }

    @GetMapping("/tags")
    public List<TagResponse> tags() {
        return service.tags();
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryResponse createCategory(@Valid @RequestBody CategoryRequest request,
                                   @AuthenticationPrincipal AuthPrincipal actor) {
        return service.saveCategory(null, request, actor.userId());
    }

    @PutMapping("/categories/{id}")
    public CategoryResponse updateCategory(@PathVariable UUID id, @Valid @RequestBody CategoryRequest request,
                                   @AuthenticationPrincipal AuthPrincipal actor) {
        return service.saveCategory(id, request, actor.userId());
    }

    @DeleteMapping("/categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(@PathVariable UUID id,
                               @AuthenticationPrincipal AuthPrincipal actor) {
        service.deleteCategory(id, actor.userId());
    }

    @PostMapping("/categories/{id}/transfer")
    public TransferCategoryResponse transferCategory(@PathVariable UUID id,
                                                     @Valid @RequestBody TransferCategoryRequest request,
                                                     @AuthenticationPrincipal AuthPrincipal actor) {
        return service.transferCategory(id, request, actor.userId());
    }

    @PostMapping("/categories/{id}/order")
    public List<CategoryResponse> reorderCategory(@PathVariable UUID id,
                                                   @Valid @RequestBody ReorderTaxonomyRequest request,
                                                   @AuthenticationPrincipal AuthPrincipal actor) {
        return service.reorderCategory(id, request.direction(), actor.userId());
    }

    @PostMapping("/tags/{id}/order")
    public List<TagResponse> reorderTag(@PathVariable UUID id,
                                       @Valid @RequestBody ReorderTaxonomyRequest request,
                                       @AuthenticationPrincipal AuthPrincipal actor) {
        return service.reorderTag(id, request.direction(), actor.userId());
    }

    @PostMapping("/tags")
    @ResponseStatus(HttpStatus.CREATED)
    public TagResponse createTag(@Valid @RequestBody TagRequest request,
                         @AuthenticationPrincipal AuthPrincipal actor) {
        return service.saveTag(null, request, actor.userId());
    }

    @PutMapping("/tags/{id}")
    public TagResponse updateTag(@PathVariable UUID id, @Valid @RequestBody TagRequest request,
                         @AuthenticationPrincipal AuthPrincipal actor) {
        return service.saveTag(id, request, actor.userId());
    }

    @DeleteMapping("/tags/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTag(@PathVariable UUID id, @AuthenticationPrincipal AuthPrincipal actor) {
        service.deleteTag(id, actor.userId());
    }
}
