package com.hashnate.marketplace.product.controller;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.product.entity.Category;
import com.hashnate.marketplace.product.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryRepository categoryRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<Category>>> getAllActiveCategories() {
        return ResponseEntity.ok(ApiResponse.ok(categoryRepository.findByActiveTrue()));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Category>> createCategory(@RequestBody Category category) {
        if (category.getSlug() == null || category.getSlug().isEmpty()) {
            category.setSlug(category.getName().toLowerCase().replaceAll("\\s+", "-"));
        }
        Category saved = categoryRepository.save(category);
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(saved, "Category created"));
    }
}
