package com.hashnate.marketplace.product.service.impl;

import com.hashnate.marketplace.common.exception.MarketplaceException;
import com.hashnate.marketplace.common.exception.ResourceNotFoundException;
import com.hashnate.marketplace.product.entity.Category;
import com.hashnate.marketplace.product.repository.CategoryRepository;
import com.hashnate.marketplace.product.service.CategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class CategoryServiceImpl implements CategoryService {

    private final CategoryRepository categoryRepository;

    @Override
    @Transactional(readOnly = true)
    public List<Category> getActiveCategories() {
        return categoryRepository.findByActiveTrueOrderByNameAsc();
    }

    @Override
    @Transactional(readOnly = true)
    public List<Category> getAllCategories() {
        return categoryRepository.findAllByOrderByNameAsc();
    }

    @Override
    @Transactional
    public Category createCategory(String name, String description, Boolean active) {
        String cleanName = normalizeName(name);
        if (categoryRepository.existsByNameIgnoreCase(cleanName)) {
            throw new MarketplaceException("Category already exists: " + cleanName, "DUPLICATE_CATEGORY");
        }

        String slug = generateUniqueSlug(cleanName, null);
        Category category = Category.builder()
                .name(cleanName)
                .slug(slug)
                .description(description != null ? description.trim() : null)
                .active(active == null || active)
                .build();

        return categoryRepository.save(category);
    }

    @Override
    @Transactional
    public Category updateCategory(Long id, String name, String description, Boolean active) {
        Category existing = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category", id));

        String cleanName = normalizeName(name);
        categoryRepository.findByNameIgnoreCase(cleanName)
                .filter(other -> !other.getId().equals(id))
                .ifPresent(other -> {
                    throw new MarketplaceException("Category already exists: " + cleanName, "DUPLICATE_CATEGORY");
                });

        if (!existing.getName().equalsIgnoreCase(cleanName)) {
            existing.setSlug(generateUniqueSlug(cleanName, id));
        }
        existing.setName(cleanName);
        if (description != null) {
            existing.setDescription(description.trim());
        }
        if (active != null) {
            existing.setActive(active);
        }
        return categoryRepository.save(existing);
    }

    @Override
    @Transactional
    public Category updateCategoryStatus(Long id, boolean active) {
        Category existing = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category", id));
        existing.setActive(active);
        return categoryRepository.save(existing);
    }

    private String normalizeName(String name) {
        if (name == null || name.trim().isEmpty()) {
            throw new MarketplaceException("Category name is required", "CATEGORY_NAME_REQUIRED");
        }
        return name.trim().replaceAll("\\s+", " ");
    }

    private String generateUniqueSlug(String name, Long ignoreId) {
        String base = name.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (base.isEmpty()) {
            base = "category";
        }
        String candidate = base;
        int suffix = 2;
        while (true) {
            var match = categoryRepository.findBySlug(candidate);
            if (match.isEmpty() || (ignoreId != null && match.get().getId().equals(ignoreId))) {
                return candidate;
            }
            candidate = base + "-" + suffix++;
        }
    }
}
