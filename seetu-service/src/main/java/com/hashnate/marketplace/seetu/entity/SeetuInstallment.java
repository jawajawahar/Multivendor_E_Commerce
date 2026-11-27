package com.hashnate.marketplace.seetu.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "seetu_installments",
        uniqueConstraints = @UniqueConstraint(name = "uk_seetu_installment_month", columnNames = {"memberId", "monthNumber"}),
        indexes = @Index(name = "idx_seetu_installment_group", columnList = "groupId"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SeetuInstallment {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long groupId;

    @Column(nullable = false)
    private Long memberId;

    @Column(nullable = false)
    private Integer monthNumber;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    /** Due on that month's draw date; null while the group is still enrolling. */
    private LocalDate dueDate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private InstallmentStatus status = InstallmentStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private PaymentMethod paymentMethod;

    @Column(length = 80)
    private String paymentReference;

    private Long recordedByUserId;

    private Instant paidAt;
}
