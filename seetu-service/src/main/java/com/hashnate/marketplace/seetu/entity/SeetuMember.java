package com.hashnate.marketplace.seetu.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "seetu_members",
        uniqueConstraints = {
                @UniqueConstraint(name = "uk_seetu_member_user", columnNames = {"groupId", "userId"}),
                @UniqueConstraint(name = "uk_seetu_member_token", columnNames = {"groupId", "tokenNumber"})
        },
        indexes = {
                @Index(name = "idx_seetu_member_user", columnList = "userId")
        })
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SeetuMember {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long groupId;

    @Column(nullable = false)
    private Long userId;

    @Column(nullable = false, length = 120)
    private String fullName;

    @Column(length = 150)
    private String email;

    @Column(nullable = false, length = 30)
    private String phone;

    /** Where the product is delivered if this member wins. */
    @Column(nullable = false, columnDefinition = "TEXT")
    private String deliveryAddress;

    @Column(length = 40)
    private String bankAccountNumber;

    /** Picked at random by the server when the member joins; the member reveals it with a one-time wheel spin. */
    @Column(nullable = false)
    private Integer tokenNumber;

    /** When the member spun the wheel; null until then. */
    private Instant tokenRevealedAt;

    /** The month this member won, or null if they haven't won yet. */
    private Integer wonMonth;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private Instant joinedAt = Instant.now();
}
