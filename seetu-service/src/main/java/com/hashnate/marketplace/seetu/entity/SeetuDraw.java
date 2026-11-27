package com.hashnate.marketplace.seetu.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "seetu_draws",
        uniqueConstraints = @UniqueConstraint(name = "uk_seetu_draw_month", columnNames = {"groupId", "monthNumber"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SeetuDraw {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long groupId;

    @Column(nullable = false)
    private Integer monthNumber;

    @Column(nullable = false)
    private Long winnerMemberId;

    @Column(nullable = false)
    private Integer winnerToken;

    /** How many members were in the draw (members behind on payments are left out). */
    @Column(nullable = false)
    private Integer eligibleCount;

    private Long drawnByUserId;

    @Column(nullable = false)
    @Builder.Default
    private Instant drawnAt = Instant.now();

    // The product order placed in the order service for the winner.
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RewardOrderStatus orderStatus;

    private Long orderId;

    @Column(length = 60)
    private String orderNumber;

    @Column(length = 500)
    private String orderError;
}
