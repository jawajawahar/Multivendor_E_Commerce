package com.hashnate.marketplace.product.controller;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.product.entity.Category;
import com.hashnate.marketplace.product.service.CategoryService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryService categoryService;

    @Data
    public static class CategoryRequest {
        private String name;
        private String description;
        private Boolean active;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Category>>> getAllActiveCategories() {
        return ResponseEntity.ok(ApiResponse.ok(categoryService.getActiveCategories()));
    }

    @GetMapping("/all")
    public ResponseEntity<ApiResponse<List<Category>>> getAllCategories() {
        return ResponseEntity.ok(ApiResponse.ok(categoryService.getAllCategories()));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Category>> createCategory(@RequestBody CategoryRequest request) {
        Category saved = categoryService.createCategory(
                request.getName(),
                request.getDescription(),
                request.getActive()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(saved, "Category created"));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<Category>> updateCategory(
            @PathVariable("id") Long id,
            @RequestBody CategoryRequest request) {
        Category updated = categoryService.updateCategory(
                id,
                request.getName(),
                request.getDescription(),
                request.getActive()
        );
        return ResponseEntity.ok(ApiResponse.ok(updated, "Category updated"));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<Category>> updateCategoryStatus(
            @PathVariable("id") Long id,
            @RequestParam("active") boolean active) {
        Category updated = categoryService.updateCategoryStatus(id, active);
        return ResponseEntity.ok(ApiResponse.ok(updated, "Category status updated"));
    }
}
