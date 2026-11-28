package com.n4marco.aoraforumbackend.modules.taxonomy.controller;

import com.n4marco.aoraforumbackend.modules.taxonomy.dto.CategoryResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.CategoryRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.ReorderTaxonomyRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagRequest;
import com.n4marco.aoraforumbackend.modules.taxonomy.service.TaxonomyService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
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

    // Liệt kê chuyên mục.
    @GetMapping("/categories")
    public List<CategoryResponse> categories() {
        return service.categories();
    }

    // Liệt kê thẻ.
    @GetMapping("/tags")
    public List<TagResponse> tags() {
        return service.tags();
    }

    // Tạo chuyên mục.
    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryResponse createCategory(@Valid @RequestBody CategoryRequest request) {
        return service.saveCategory(null, request);
    }

    // Sửa chuyên mục.
    @PutMapping("/categories/{id}")
    public CategoryResponse updateCategory(@PathVariable UUID id, @Valid @RequestBody CategoryRequest request) {
        return service.saveCategory(id, request);
    }

    // Xóa chuyên mục.
    @DeleteMapping("/categories/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(@PathVariable UUID id) {
        service.deleteCategory(id);
    }

    // Đổi thứ tự chuyên mục.
    @PostMapping("/categories/{id}/order")
    public List<CategoryResponse> reorderCategory(@PathVariable UUID id,
                                                   @Valid @RequestBody ReorderTaxonomyRequest request) {
        return service.reorderCategory(id, request.direction());
    }

    // Tạo thẻ.
    @PostMapping("/tags")
    @ResponseStatus(HttpStatus.CREATED)
    public TagResponse createTag(@Valid @RequestBody TagRequest request) {
        return service.saveTag(null, request);
    }

    // Sửa thẻ.
    @PutMapping("/tags/{id}")
    public TagResponse updateTag(@PathVariable UUID id, @Valid @RequestBody TagRequest request) {
        return service.saveTag(id, request);
    }

    // Xóa thẻ.
    @DeleteMapping("/tags/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTag(@PathVariable UUID id) {
        service.deleteTag(id);
    }
}
