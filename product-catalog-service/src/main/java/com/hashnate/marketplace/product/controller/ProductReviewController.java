package com.hashnate.marketplace.product.controller;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.product.client.OrderClient;
import com.hashnate.marketplace.product.entity.Product;
import com.hashnate.marketplace.product.entity.ProductReview;
import com.hashnate.marketplace.product.repository.ProductReviewRepository;
import com.hashnate.marketplace.product.repository.ProductRepository;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/products/{productId}/reviews")
@RequiredArgsConstructor
public class ProductReviewController {

    private final ProductReviewRepository reviewRepo;
    private final ProductRepository productRepo;
    private final OrderClient orderClient;

    // ───── DTOs ─────────────────────────────────────────────────────────────

    @Data
    public static class ReviewRequest {
        private Long userId;
        private String userName;
        private Integer rating;   // 1–5
        private String comment;
    }

    public record ReviewView(
            Long id,
            Long productId,
            Long userId,
            String userName,
            int rating,
            String comment,
            boolean verifiedPurchase,
            Instant createdAt
    ) {}

    public record ReviewEligibility(
            boolean canReview,
            boolean hasPurchased,
            boolean alreadyReviewed,
            String message
    ) {}

    public record RatingSummary(
            double average,
            long totalCount,
            Map<Integer, Long> breakdown
    ) {}

    // ───── Endpoints ─────────────────────────────────────────────────────────

    /** GET /api/v1/products/{productId}/reviews?page=0&size=10 */
    @GetMapping
    public ResponseEntity<ApiResponse<Page<ReviewView>>> listReviews(
            @PathVariable Long productId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {

        Page<ReviewView> views = reviewRepo
                .findByProductIdOrderByCreatedAtDesc(productId, PageRequest.of(page, size))
                .map(r -> new ReviewView(r.getId(), r.getProductId(), r.getUserId(),
                        r.getUserName(), r.getRating(), r.getComment(),
                        Boolean.TRUE.equals(r.getVerifiedPurchase()), r.getCreatedAt()));
        return ResponseEntity.ok(ApiResponse.ok(views));
    }

    /** GET /api/v1/products/{productId}/reviews/eligibility?userId=123 */
    @GetMapping("/eligibility")
    public ResponseEntity<ApiResponse<ReviewEligibility>> checkEligibility(
            @PathVariable Long productId,
            @RequestParam Long userId) {

        boolean alreadyReviewed = reviewRepo.existsByProductIdAndUserId(productId, userId);
        if (alreadyReviewed) {
            return ResponseEntity.ok(ApiResponse.ok(new ReviewEligibility(
                    false, true, true, "You have already reviewed this product."
            )));
        }

        boolean hasPurchased = false;
        try {
            ApiResponse<Boolean> res = orderClient.verifyPurchase(userId, productId);
            hasPurchased = res != null && Boolean.TRUE.equals(res.getData());
        } catch (Exception e) {
            // Feign call fallback
        }

        if (!hasPurchased) {
            return ResponseEntity.ok(ApiResponse.ok(new ReviewEligibility(
                    false, false, false, "Only customers who bought and received this product can write a review."
            )));
        }

        return ResponseEntity.ok(ApiResponse.ok(new ReviewEligibility(
                true, true, false, "Eligible to write a review."
        )));
    }

    /** GET /api/v1/products/{productId}/reviews/summary */
    @GetMapping("/summary")
    public ResponseEntity<ApiResponse<RatingSummary>> summary(@PathVariable Long productId) {
        double avg = reviewRepo.averageRatingByProductId(productId);
        long total = reviewRepo.countByProductId(productId);

        // breakdown per star — load all reviews once
        java.util.List<ProductReview> all = reviewRepo
                .findByProductIdOrderByCreatedAtDesc(productId, PageRequest.of(0, Integer.MAX_VALUE))
                .getContent();

        Map<Integer, Long> breakdown = new java.util.LinkedHashMap<>();
        for (int s = 5; s >= 1; s--) {
            final int star = s;
            breakdown.put(star, all.stream().filter(r -> r.getRating() == star).count());
        }
        return ResponseEntity.ok(ApiResponse.ok(new RatingSummary(avg, total, breakdown)));
    }

    /** POST /api/v1/products/{productId}/reviews */
    @PostMapping
    public ResponseEntity<ApiResponse<ReviewView>> addReview(
            @PathVariable Long productId,
            @RequestBody ReviewRequest req) {

        if (req.getRating() == null || req.getRating() < 1 || req.getRating() > 5) {
            return ResponseEntity.badRequest()
                    .body(ApiResponse.error("Rating must be between 1 and 5", "INVALID_RATING"));
        }
        if (reviewRepo.existsByProductIdAndUserId(productId, req.getUserId())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(ApiResponse.error("You have already reviewed this product", "DUPLICATE_REVIEW"));
        }

        // Verify that the user has a DELIVERED order for this product
        boolean isVerified = false;
        try {
            ApiResponse<Boolean> res = orderClient.verifyPurchase(req.getUserId(), productId);
            isVerified = res != null && Boolean.TRUE.equals(res.getData());
        } catch (Exception e) {
            // If order service check fails, reject review
        }

        if (!isVerified) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(ApiResponse.error("Only verified buyers who have received delivery of this product can write a review.", "VERIFIED_PURCHASE_REQUIRED"));
        }

        ProductReview saved = reviewRepo.save(ProductReview.builder()
                .productId(productId)
                .userId(req.getUserId())
                .userName(req.getUserName())
                .rating(req.getRating())
                .comment(req.getComment())
                .verifiedPurchase(true)
                .build());

        // Update product aggregate rating
        productRepo.findById(productId).ifPresent(p -> {
            p.setAverageRating(reviewRepo.averageRatingByProductId(productId));
            p.setReviewCount((int) reviewRepo.countByProductId(productId));
            productRepo.save(p);
        });

        ReviewView view = new ReviewView(saved.getId(), saved.getProductId(), saved.getUserId(),
                saved.getUserName(), saved.getRating(), saved.getComment(),
                Boolean.TRUE.equals(saved.getVerifiedPurchase()), saved.getCreatedAt());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(view, "Review submitted"));
    }

    /** DELETE /api/v1/products/{productId}/reviews/{reviewId} (admin/owner) */
    @DeleteMapping("/{reviewId}")
    public ResponseEntity<ApiResponse<Void>> deleteReview(
            @PathVariable Long productId,
            @PathVariable Long reviewId) {
        reviewRepo.findById(reviewId).ifPresent(r -> {
            reviewRepo.delete(r);
            // Recalculate
            productRepo.findById(productId).ifPresent(p -> {
                p.setAverageRating(reviewRepo.averageRatingByProductId(productId));
                p.setReviewCount((int) reviewRepo.countByProductId(productId));
                productRepo.save(p);
            });
        });
        return ResponseEntity.ok(ApiResponse.ok(null, "Review deleted"));
    }
}
