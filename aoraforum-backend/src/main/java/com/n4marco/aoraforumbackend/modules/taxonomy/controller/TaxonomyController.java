package com.n4marco.aoraforumbackend.modules.taxonomy.controller;

import com.n4marco.aoraforumbackend.modules.taxonomy.dto.CategoryResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.dto.TagResponse;
import com.n4marco.aoraforumbackend.modules.taxonomy.service.TaxonomyService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class TaxonomyController {
    
    private final TaxonomyService service;

    @GetMapping("/categories")
    public List<CategoryResponse> categories() {
        return service.categories();
    }

    @GetMapping("/tags")
    public List<TagResponse> tags() {
        return service.tags();
    }
}
