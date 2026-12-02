package com.hashnate.marketplace.product.service;

import com.hashnate.marketplace.common.dto.ProductDto;
import com.hashnate.marketplace.common.enums.ProductStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.util.List;

public interface ProductService {
    ProductDto createProduct(Long vendorId, Long categoryId, String name, String sku, String description, BigDecimal price, BigDecimal compareAtPrice, List<String> imageUrls);
    ProductDto updateProduct(Long productId, Long categoryId, String name, String sku, String description, BigDecimal price, BigDecimal compareAtPrice, List<String> imageUrls, Integer availableStock);
    ProductDto getProductById(Long id);
    ProductDto getProductBySlug(String slug);
    Page<ProductDto> getProductsByCategory(Long categoryId, Pageable pageable);
    Page<ProductDto> getProductsByVendor(Long vendorId, Pageable pageable);
    Page<ProductDto> getAllProductsByVendor(Long vendorId, Pageable pageable);
    Page<ProductDto> getProductsByStatus(ProductStatus status, Pageable pageable);
    List<ProductDto> getProductsWithKeysetPagination(Long cursorId, int limit);
    ProductDto updateProductStatus(Long productId, ProductStatus status);
    ProductDto updateProductStatus(Long productId, ProductStatus status, BigDecimal commissionRate);
    ProductDto updateProductCommission(Long productId, BigDecimal commissionRate);
    void deleteProduct(Long productId);

    // DSA Capabilities
    List<String> autocompleteSearch(String prefix, int limit);
    List<ProductDto> getTrendingProducts(int limit);
}
