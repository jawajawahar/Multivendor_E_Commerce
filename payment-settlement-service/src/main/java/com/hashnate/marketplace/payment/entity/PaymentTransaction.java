package com.hashnate.marketplace.payment.entity;

import com.hashnate.marketplace.common.enums.PaymentStatus;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "payment_transactions", indexes = {
        @Index(name = "idx_pay_order", columnList = "orderId"),
        @Index(name = "idx_pay_tx_id", columnList = "transactionId", unique = true)
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String transactionId;

    @Column(nullable = false)
    private Long orderId;

    @Column(nullable = false, length = 60)
    private String orderNumber;

    @Column(nullable = false)
    private Long customerId;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    @Column(nullable = false, length = 10)
    @Builder.Default
    private String currency = "LKR";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentStatus status;

    @Column(length = 60)
    private String paymentProvider;

    @Column(length = 120)
    private String providerReference;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private Instant processedAt = Instant.now();
}
