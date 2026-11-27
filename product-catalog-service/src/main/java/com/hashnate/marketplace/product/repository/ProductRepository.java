package com.hashnate.marketplace.product.repository;

import com.hashnate.marketplace.common.enums.ProductStatus;
import com.hashnate.marketplace.product.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, Long> {

    @EntityGraph(attributePaths = {"imageUrls"})
    Optional<Product> findBySlug(String slug);

    @EntityGraph(attributePaths = {"imageUrls"})
    Optional<Product> findBySku(String sku);

    /**
     * Query Optimization: Uses composite index (categoryId, status) and EntityGraph
     * to eliminate N+1 queries when loading catalog pages.
     */
    @EntityGraph(attributePaths = {"imageUrls"})
    Page<Product> findByCategoryIdAndStatus(Long categoryId, ProductStatus status, Pageable pageable);

    /**
     * Query Optimization: Composite index (vendorId, status) for isolated vendor store querying.
     */
    @EntityGraph(attributePaths = {"imageUrls"})
    Page<Product> findByVendorIdAndStatus(Long vendorId, ProductStatus status, Pageable pageable);

    /**
     * Seller view: every listing a vendor owns regardless of moderation status.
     */
    @EntityGraph(attributePaths = {"imageUrls"})
    Page<Product> findByVendorId(Long vendorId, Pageable pageable);

    @EntityGraph(attributePaths = {"imageUrls"})
    Page<Product> findByStatus(ProductStatus status, Pageable pageable);

    /**
     * Query Optimization: Keyset / Cursor-based Pagination
     * Bypasses slow OFFSET scans on large catalog datasets by seeking directly via indexed primary key.
     */
    @Query("""
        SELECT p FROM Product p
        WHERE p.status = :status
          AND (:cursorId IS NULL OR p.id < :cursorId)
        ORDER BY p.id DESC
    """)
    List<Product> findNextPageWithKeyset(
            @Param("status") ProductStatus status,
            @Param("cursorId") Long cursorId,
            Pageable pageable
    );

    @Query("SELECT p.name FROM Product p WHERE p.status = 'APPROVED'")
    List<String> findAllApprovedProductNames();
}
