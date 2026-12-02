package com.hashnate.marketplace.product.service;

import com.hashnate.marketplace.product.entity.Category;

import java.util.List;

public interface CategoryService {
    List<Category> getActiveCategories();
    List<Category> getAllCategories();
    Category createCategory(String name, String description, Boolean active);
    Category updateCategory(Long id, String name, String description, Boolean active);
    Category updateCategoryStatus(Long id, boolean active);
}
