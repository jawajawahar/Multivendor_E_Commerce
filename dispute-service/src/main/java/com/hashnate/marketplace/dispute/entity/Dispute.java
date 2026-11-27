package com.hashnate.marketplace.dispute.entity;

import com.hashnate.marketplace.common.enums.DisputeStatus;
import com.hashnate.marketplace.common.enums.DisputeType;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "disputes", indexes = {
        @Index(name = "idx_dispute_number", columnList = "disputeNumber", unique = true),
        @Index(name = "idx_dispute_vendor", columnList = "vendorId, status"),
        @Index(name = "idx_dispute_customer", columnList = "customerId, status"),
        @Index(name = "idx_dispute_order", columnList = "orderId")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Dispute {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String disputeNumber;

    @Column(nullable = false)
    private Long orderId;

    private Long orderItemId;

    @Column(nullable = false)
    private Long vendorId;

    @Column(nullable = false)
    private Long customerId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private DisputeType disputeType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private DisputeStatus status = DisputeStatus.OPENED;

    @Column(nullable = false, length = 250)
    private String reason;

    @Column(columnDefinition = "TEXT")
    private String customerDescription;

    @Column(columnDefinition = "TEXT")
    private String vendorResponse;

    @Column(columnDefinition = "TEXT")
    private String adminDecisionNotes;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal disputedAmount;

    @Builder.Default
    private boolean payoutHeld = true;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(name = "dispute_evidence_urls", joinColumns = @JoinColumn(name = "dispute_id"))
    @Column(name = "evidence_url")
    @Builder.Default
    private List<String> evidenceUrls = new ArrayList<>();

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();

    private Instant resolvedAt;
}
