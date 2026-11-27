package com.hashnate.marketplace.order.entity;

import com.hashnate.marketplace.common.enums.OrderStatus;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/**
 * Vendor-Specific Fulfilment Record (Sub-Order)
 * Enables complete seller data isolation and independent shipment workflows.
 */
@Entity
@Table(name = "vendor_sub_orders", indexes = {
        @Index(name = "idx_sub_order_number", columnList = "subOrderNumber", unique = true),
        @Index(name = "idx_sub_vendor_status", columnList = "vendorId, status, createdAt"),
        @Index(name = "idx_sub_parent_order", columnList = "order_id")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VendorSubOrder {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 80)
    private String subOrderNumber;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @Column(nullable = false)
    private Long vendorId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private OrderStatus status = OrderStatus.PENDING_PAYMENT;

    @OneToMany(mappedBy = "subOrder", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @Builder.Default
    private List<OrderItem> items = new ArrayList<>();

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal subTotal;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal shippingAmount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal taxAmount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal discountAmount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal platformCommissionTotal;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal vendorNetEarnings;

    private String carrierName;
    private String trackingNumber;
    private Instant estimatedDelivery;
    private Instant dispatchedAt;
    private Instant deliveredAt;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();

    public void addItem(OrderItem item) {
        items.add(item);
        item.setSubOrder(this);
    }
}
