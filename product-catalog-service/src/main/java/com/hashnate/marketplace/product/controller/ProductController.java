package com.hashnate.marketplace.product.controller;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.common.dto.ProductDto;
import com.hashnate.marketplace.common.enums.ProductStatus;
import com.hashnate.marketplace.product.entity.Category;
import com.hashnate.marketplace.product.repository.CategoryRepository;
import com.hashnate.marketplace.product.service.ProductService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/products")
@RequiredArgsConstructor
public class ProductController {

    private final ProductService productService;
    private final CategoryRepository categoryRepository;

    @Data
    public static class CreateProductRequest {
        private Long vendorId;
        private Long categoryId;
        private String name;
        private String sku;
        private String description;
        private BigDecimal price;
        private BigDecimal compareAtPrice;
        private List<String> imageUrls;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ProductDto>> createProduct(@RequestBody CreateProductRequest request) {
        ProductDto created = productService.createProduct(
                request.getVendorId(),
                request.getCategoryId(),
                request.getName(),
                request.getSku(),
                request.getDescription(),
                request.getPrice(),
                request.getCompareAtPrice(),
                request.getImageUrls()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(created, "Product submitted for approval"));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductDto>> getProductById(@PathVariable("id") Long id) {
        ProductDto product = productService.getProductById(id);
        return ResponseEntity.ok(ApiResponse.ok(product));
    }

    @GetMapping("/slug/{slug}")
    public ResponseEntity<ApiResponse<ProductDto>> getProductBySlug(@PathVariable("slug") String slug) {
        ProductDto product = productService.getProductBySlug(slug);
        return ResponseEntity.ok(ApiResponse.ok(product));
    }

    @GetMapping("/category/{categoryId}")
    public ResponseEntity<ApiResponse<Page<ProductDto>>> getProductsByCategory(
            @PathVariable("categoryId") Long categoryId,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "20") int size) {
        Page<ProductDto> products = productService.getProductsByCategory(categoryId, PageRequest.of(page, size));
        return ResponseEntity.ok(ApiResponse.ok(products));
    }

    @GetMapping("/vendor/{vendorId}")
    public ResponseEntity<ApiResponse<Page<ProductDto>>> getProductsByVendor(
            @PathVariable("vendorId") Long vendorId,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "20") int size) {
        Page<ProductDto> products = productService.getProductsByVendor(vendorId, PageRequest.of(page, size));
        return ResponseEntity.ok(ApiResponse.ok(products));
    }

    /**
     * Seller Central: all of a vendor's listings, including ones awaiting approval or rejected.
     */
    @GetMapping("/vendor/{vendorId}/all")
    public ResponseEntity<ApiResponse<Page<ProductDto>>> getAllProductsByVendor(
            @PathVariable("vendorId") Long vendorId,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "50") int size) {
        Page<ProductDto> products = productService.getAllProductsByVendor(vendorId, PageRequest.of(page, size));
        return ResponseEntity.ok(ApiResponse.ok(products));
    }

    /**
     * Admin moderation queue, e.g. /status/PENDING_APPROVAL.
     */
    @GetMapping("/status/{status}")
    public ResponseEntity<ApiResponse<Page<ProductDto>>> getProductsByStatus(
            @PathVariable("status") ProductStatus status,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "50") int size) {
        Page<ProductDto> products = productService.getProductsByStatus(status, PageRequest.of(page, size));
        return ResponseEntity.ok(ApiResponse.ok(products));
    }

    /**
     * Query Optimization Endpoint: Keyset cursor pagination avoiding OFFSET performance issues.
     */
    @GetMapping("/keyset")
    public ResponseEntity<ApiResponse<List<ProductDto>>> getProductsWithKeyset(
            @RequestParam(name = "cursorId", required = false) Long cursorId,
            @RequestParam(name = "limit", defaultValue = "20") int limit) {
        List<ProductDto> products = productService.getProductsWithKeysetPagination(cursorId, limit);
        return ResponseEntity.ok(ApiResponse.ok(products));
    }

    /**
     * DSA Endpoint: Autocomplete Prefix Tree (Trie)
     */
    @GetMapping("/autocomplete")
    public ResponseEntity<ApiResponse<List<String>>> autocomplete(
            @RequestParam("prefix") String prefix,
            @RequestParam(name = "limit", defaultValue = "10") int limit) {
        List<String> suggestions = productService.autocompleteSearch(prefix, limit);
        return ResponseEntity.ok(ApiResponse.ok(suggestions));
    }

    /**
     * DSA Endpoint: Min-Heap / PriorityQueue Top-K Trending Products
     */
    @GetMapping("/trending")
    public ResponseEntity<ApiResponse<List<ProductDto>>> getTrending(
            @RequestParam(name = "limit", defaultValue = "10") int limit) {
        List<ProductDto> trending = productService.getTrendingProducts(limit);
        return ResponseEntity.ok(ApiResponse.ok(trending));
    }

    @Data
    public static class UpdateProductRequest {
        private Long categoryId;
        private String name;
        private String sku;
        private String description;
        private BigDecimal price;
        private BigDecimal compareAtPrice;
        private List<String> imageUrls;
        private Integer stock;
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductDto>> updateProduct(
            @PathVariable("id") Long id,
            @RequestBody UpdateProductRequest request) {
        ProductDto updated = productService.updateProduct(
                id,
                request.getCategoryId(),
                request.getName(),
                request.getSku(),
                request.getDescription(),
                request.getPrice(),
                request.getCompareAtPrice(),
                request.getImageUrls(),
                request.getStock()
        );
        return ResponseEntity.ok(ApiResponse.ok(updated, "Product updated successfully"));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<ProductDto>> updateStatus(
            @PathVariable("id") Long id,
            @RequestParam("status") ProductStatus status,
            @RequestParam(name = "commissionRate", required = false) BigDecimal commissionRate) {
        ProductDto updated = productService.updateProductStatus(id, status, commissionRate);
        return ResponseEntity.ok(ApiResponse.ok(updated, "Product status updated"));
    }

    @PatchMapping("/{id}/commission")
    public ResponseEntity<ApiResponse<ProductDto>> updateCommission(
            @PathVariable("id") Long id,
            @RequestParam("commissionRate") BigDecimal commissionRate) {
        ProductDto updated = productService.updateProductCommission(id, commissionRate);
        return ResponseEntity.ok(ApiResponse.ok(updated, "Product commission updated"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteProduct(@PathVariable("id") Long id) {
        productService.deleteProduct(id);
        return ResponseEntity.ok(ApiResponse.ok(null, "Product deleted"));
    }
}
