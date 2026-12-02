package com.hashnate.marketplace.product.service.impl;

import com.hashnate.marketplace.common.dsa.AutocompleteTrie;
import com.hashnate.marketplace.common.dsa.LruCache;
import com.hashnate.marketplace.common.dsa.TopKTracker;
import com.hashnate.marketplace.common.dto.ProductDto;
import com.hashnate.marketplace.common.enums.ProductStatus;
import com.hashnate.marketplace.common.exception.MarketplaceException;
import com.hashnate.marketplace.common.exception.ResourceNotFoundException;
import com.hashnate.marketplace.product.entity.Category;
import com.hashnate.marketplace.product.entity.Product;
import com.hashnate.marketplace.product.repository.CategoryRepository;
import com.hashnate.marketplace.product.repository.ProductRepository;
import com.hashnate.marketplace.product.repository.ProductReviewRepository;
import com.hashnate.marketplace.product.service.ProductService;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProductServiceImpl implements ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;
    private final ProductReviewRepository productReviewRepository;

    // DSA Component 1: Autocomplete Prefix Tree (Trie)
    private final AutocompleteTrie searchTrie = new AutocompleteTrie();

    // DSA Component 2: High-speed O(1) in-memory LRU Cache (Capacity 1000 items)
    private final LruCache<Long, ProductDto> productLruCache = new LruCache<>(1000);

    // DSA Component 3: Min-Heap / PriorityQueue based Top-K Trending Tracker
    private final TopKTracker<Long> trendingTracker = new TopKTracker<>(20);

    @PostConstruct
    public void initTrie() {
        // Pre-warm the Trie with existing approved catalog items
        List<String> productNames = productRepository.findAllApprovedProductNames();
        for (String name : productNames) {
            searchTrie.insert(name, 1);
        }
    }

    @Override
    @Transactional
    public ProductDto createProduct(Long vendorId, Long categoryId, String name, String sku,
                                    String description, BigDecimal price, BigDecimal compareAtPrice,
                                    List<String> imageUrls) {
        if (categoryId == null) {
            throw new MarketplaceException("Category is required", "CATEGORY_REQUIRED");
        }
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category", categoryId));
        if (!category.isActive()) {
            throw new MarketplaceException("Selected category is inactive: " + category.getName(), "CATEGORY_INACTIVE");
        }

        if (productRepository.findBySku(sku).isPresent()) {
            throw new MarketplaceException("SKU already exists: " + sku, "DUPLICATE_SKU");
        }

        String slug = generateSlug(name) + "-" + System.currentTimeMillis() % 100000;

        Product product = Product.builder()
                .vendorId(vendorId)
                .categoryId(category.getId())
                .name(name)
                .slug(slug)
                .sku(sku)
                .description(description)
                .price(price)
                .compareAtPrice(compareAtPrice)
                .status(ProductStatus.PENDING_APPROVAL)
                .imageUrls(imageUrls != null ? imageUrls : new ArrayList<>())
                .build();

        Product saved = productRepository.save(product);
        searchTrie.insert(saved.getName(), 1);

        ProductDto dto = mapToDto(saved, category.getName());
        productLruCache.put(dto.getId(), dto);
        return dto;
    }

    @Override
    @Transactional(readOnly = true)
    public ProductDto getProductById(Long id) {
        // Fast path: Check O(1) LRU Cache
        ProductDto cached = productLruCache.get(id);
        if (cached != null) {
            trendingTracker.record(id, 1);
            return cached;
        }

        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));

        Category category = categoryRepository.findById(product.getCategoryId()).orElse(null);
        ProductDto dto = mapToDto(product, category != null ? category.getName() : "General");

        productLruCache.put(id, dto);
        trendingTracker.record(id, 1);
        return dto;
    }

    @Override
    @Transactional(readOnly = true)
    public ProductDto getProductBySlug(String slug) {
        Product product = productRepository.findBySlug(slug)
                .orElseThrow(() -> new ResourceNotFoundException("Product Slug", slug));

        Category category = categoryRepository.findById(product.getCategoryId()).orElse(null);
        ProductDto dto = mapToDto(product, category != null ? category.getName() : "General");

        trendingTracker.record(dto.getId(), 1);
        return dto;
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ProductDto> getProductsByCategory(Long categoryId, Pageable pageable) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category", categoryId));
        return productRepository.findByCategoryIdAndStatus(categoryId, ProductStatus.APPROVED, pageable)
                .map(p -> mapToDto(p, category.getName()));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ProductDto> getProductsByVendor(Long vendorId, Pageable pageable) {
        return productRepository.findByVendorIdAndStatus(vendorId, ProductStatus.APPROVED, pageable)
                .map(p -> mapToDto(p, "Store Catalog"));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ProductDto> getAllProductsByVendor(Long vendorId, Pageable pageable) {
        return productRepository.findByVendorId(vendorId, pageable)
                .map(p -> mapToDto(p, "Store Catalog"));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<ProductDto> getProductsByStatus(ProductStatus status, Pageable pageable) {
        return productRepository.findByStatus(status, pageable)
                .map(p -> mapToDto(p, "Catalog"));
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDto> getProductsWithKeysetPagination(Long cursorId, int limit) {
        Pageable limitPageable = PageRequest.of(0, limit);
        List<Product> products = productRepository.findNextPageWithKeyset(
                ProductStatus.APPROVED, cursorId, limitPageable
        );
        return products.stream()
                .map(p -> mapToDto(p, "Catalog"))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional
    public ProductDto updateProductStatus(Long productId, ProductStatus status) {
        return updateProductStatus(productId, status, null);
    }

    @Override
    @Transactional
    public ProductDto updateProductStatus(Long productId, ProductStatus status, BigDecimal commissionRate) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", productId));
        product.setStatus(status);
        if (commissionRate != null) {
            product.setCommissionRate(commissionRate);
        }
        Product updated = productRepository.save(product);

        if (status == ProductStatus.APPROVED) {
            searchTrie.insert(updated.getName(), 5);
        }

        Category category = categoryRepository.findById(updated.getCategoryId()).orElse(null);
        ProductDto dto = mapToDto(updated, category != null ? category.getName() : "Catalog");
        productLruCache.put(productId, dto);
        return dto;
    }

    @Override
    @Transactional
    public ProductDto updateProductCommission(Long productId, BigDecimal commissionRate) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", productId));
        if (commissionRate != null) {
            product.setCommissionRate(commissionRate);
        }
        Product updated = productRepository.save(product);

        Category category = categoryRepository.findById(updated.getCategoryId()).orElse(null);
        ProductDto dto = mapToDto(updated, category != null ? category.getName() : "Catalog");
        productLruCache.put(productId, dto);
        return dto;
    }

    @Override
    public List<String> autocompleteSearch(String prefix, int limit) {
        return searchTrie.suggest(prefix, limit);
    }

    @Override
    @Transactional(readOnly = true)
    public List<ProductDto> getTrendingProducts(int limit) {
        List<TopKTracker.RankedItem<Long>> ranked = trendingTracker.getTopK();
        List<ProductDto> result = new ArrayList<>();
        for (TopKTracker.RankedItem<Long> item : ranked) {
            try {
                result.add(getProductById(item.getItem()));
                if (result.size() >= limit) break;
            } catch (Exception ignored) {}
        }
        return result;
    }

    @Override
    @Transactional
    public ProductDto updateProduct(Long productId, Long categoryId, String name, String sku,
                                    String description, BigDecimal price, BigDecimal compareAtPrice,
                                    List<String> imageUrls, Integer availableStock) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", productId));

        if (categoryId != null) {
            categoryRepository.findById(categoryId)
                    .orElseThrow(() -> new ResourceNotFoundException("Category", categoryId));
            product.setCategoryId(categoryId);
        }
        if (name != null && !name.isBlank()) {
            product.setName(name.trim());
            searchTrie.insert(product.getName(), 1);
        }
        if (sku != null && !sku.isBlank()) {
            product.setSku(sku.trim());
        }
        if (description != null) {
            product.setDescription(description);
        }
        if (price != null) {
            product.setPrice(price);
        }
        product.setCompareAtPrice(compareAtPrice);
        if (imageUrls != null) {
            product.setImageUrls(new ArrayList<>(imageUrls));
        }
        if (availableStock != null) {
            product.setAvailableStock(Math.max(0, availableStock));
        }

        Product saved = productRepository.save(product);
        String catName = categoryRepository.findById(saved.getCategoryId())
                .map(Category::getName)
                .orElse("General");
        ProductDto dto = mapToDto(saved, catName);
        productLruCache.put(saved.getId(), dto);
        return dto;
    }

    @Override
    @Transactional
    public void deleteProduct(Long productId) {
        Product product = productRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Product", productId));
        productReviewRepository.deleteByProductId(productId);
        productRepository.delete(product);
    }

    private String generateSlug(String input) {
        return input.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9\\s]", "")
                .replaceAll("\\s+", "-");
    }

    private ProductDto mapToDto(Product p, String categoryName) {
        return ProductDto.builder()
                .id(p.getId())
                .vendorId(p.getVendorId())
                .categoryId(p.getCategoryId())
                .categoryName(categoryName)
                .name(p.getName())
                .slug(p.getSlug())
                .sku(p.getSku())
                .description(p.getDescription())
                .price(p.getPrice())
                .compareAtPrice(p.getCompareAtPrice())
                .status(p.getStatus())
                .imageUrls(p.getImageUrls())
                .availableStock(p.getAvailableStock())
                .averageRating(p.getAverageRating())
                .reviewCount(p.getReviewCount())
                .commissionRate(p.getCommissionRate() != null ? p.getCommissionRate() : new BigDecimal("10.00"))
                .build();
    }
}
