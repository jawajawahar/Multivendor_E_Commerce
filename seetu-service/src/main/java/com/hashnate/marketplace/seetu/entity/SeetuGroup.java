package com.hashnate.marketplace.seetu.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

/**
 * One seetu: a fixed number of members each pay a monthly installment, and one member per month
 * wins the product. Members = months, so every member wins exactly once.
 */
@Entity
@Table(name = "seetu_groups", indexes = {
        @Index(name = "idx_seetu_group_status", columnList = "status")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SeetuGroup {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    // Product snapshot taken from the catalog when the group is created.
    @Column(nullable = false)
    private Long productId;

    @Column(nullable = false)
    private Long vendorId;

    @Column(nullable = false, length = 255)
    private String productName;

    @Column(length = 100)
    private String productSku;

    @Column(length = 1000)
    private String productImageUrl;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal productPrice;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal monthlyInstallment;

    /** Number of members, which is also the number of months. */
    @Column(nullable = false)
    private Integer totalMembers;

    /** Day of the month the draw happens (1-28, so it exists in every month). */
    @Column(nullable = false)
    private Integer drawDayOfMonth;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private SeetuGroupStatus status = SeetuGroupStatus.ENROLLING;

    /** Set when the group fills up; month N's draw is this date plus N-1 months. */
    private LocalDate firstDrawDate;

    @Column(nullable = false)
    @Builder.Default
    private Integer drawsCompleted = 0;

    private Long createdByUserId;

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

    public LocalDate drawDateForMonth(int month) {
        return firstDrawDate == null ? null : firstDrawDate.plusMonths(month - 1L);
    }
}
