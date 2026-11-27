package com.hashnate.marketplace.payment.entity;

import com.hashnate.marketplace.common.enums.SettlementStatus;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "settlement_statements", indexes = {
        @Index(name = "idx_settle_vendor_status", columnList = "vendorId, status"),
        @Index(name = "idx_settle_statement_no", columnList = "statementNumber", unique = true)
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SettlementStatement {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String statementNumber;

    @Column(nullable = false)
    private Long vendorId;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal grossSales;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal marketplaceCommission;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal shippingDeduction;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal refundsAdjustment;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal netPayoutAmount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private SettlementStatus status = SettlementStatus.STATEMENT_GENERATED;

    private String bankReference;
    private Instant periodStart;
    private Instant periodEnd;
    private Instant approvedAt;
    private Instant paidAt;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
