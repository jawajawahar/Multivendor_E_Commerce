package com.hashnate.marketplace.payment.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

/**
 * Immutable Financial Ledger Entry for auditing and marketplace financial reconciliation.
 */
@Entity
@Table(name = "financial_ledger_entries", indexes = {
        @Index(name = "idx_ledger_vendor", columnList = "vendorId, entryType"),
        @Index(name = "idx_ledger_order", columnList = "orderId")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FinancialLedgerEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long vendorId;

    private Long orderId;
    private Long subOrderId;

    @Column(nullable = false, length = 50)
    private String entryType; // SALE_CREDIT, COMMISSION_DEBIT, SHIPPING_CREDIT, REFUND_DEBIT, PAYOUT_DEBIT, DISPUTE_HOLD

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 10)
    @Builder.Default
    private String currency = "LKR";

    private String notes;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
