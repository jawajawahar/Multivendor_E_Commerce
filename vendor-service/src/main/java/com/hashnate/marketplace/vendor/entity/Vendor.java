package com.hashnate.marketplace.vendor.entity;

import com.hashnate.marketplace.common.enums.KycStatus;
import com.hashnate.marketplace.common.enums.PayoutSchedule;
import com.hashnate.marketplace.common.enums.VendorStatus;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "vendors", indexes = {
        @Index(name = "idx_vendor_slug", columnList = "storeSlug", unique = true),
        @Index(name = "idx_vendor_status", columnList = "status"),
        @Index(name = "idx_vendor_owner", columnList = "ownerUserId")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Vendor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long ownerUserId;

    @Column(nullable = false, length = 120)
    private String storeName;

    @Column(nullable = false, unique = true, length = 150)
    private String storeSlug;

    @Column(nullable = false, length = 120)
    private String businessEmail;

    @Column(length = 30)
    private String businessPhone;

    @Column(columnDefinition = "TEXT")
    private String description;

    private String logoUrl;
    private String bannerUrl;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private VendorStatus status = VendorStatus.PENDING_APPROVAL;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private KycStatus kycStatus = KycStatus.NOT_SUBMITTED;

    @Column(precision = 5, scale = 2, nullable = false)
    @Builder.Default
    private BigDecimal commissionRatePercentage = new BigDecimal("10.00");

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private PayoutSchedule payoutSchedule = PayoutSchedule.FORTNIGHTLY;

    @Builder.Default
    private Double averageRating = 0.0;

    @Builder.Default
    private Integer totalReviews = 0;

    @Builder.Default
    private Double disputeRate = 0.0;

    @Column(nullable = false, columnDefinition = "boolean default false")
    @Builder.Default
    private boolean platformOwned = false;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();

    @Column(nullable = false)
    @Builder.Default
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = Instant.now();
    }
}
