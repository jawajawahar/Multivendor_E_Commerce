package com.hashnate.marketplace.order.entity;

import com.hashnate.marketplace.common.enums.OrderStatus;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "customer_orders", indexes = {
        @Index(name = "idx_order_number", columnList = "orderNumber", unique = true),
        @Index(name = "idx_order_customer_status", columnList = "customerId, overallStatus"),
        @Index(name = "idx_order_created_at", columnList = "createdAt")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 60)
    private String orderNumber;

    @Column(nullable = false)
    private Long customerId;

    @Column(nullable = false, length = 120)
    private String customerEmail;

    @Column(nullable = false, length = 100)
    private String customerName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private OrderStatus overallStatus = OrderStatus.PENDING_PAYMENT;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @Builder.Default
    private List<VendorSubOrder> vendorSubOrders = new ArrayList<>();

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalItemsAmount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalShippingAmount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalTaxAmount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalDiscountAmount;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal grandTotal;

    @Column(columnDefinition = "TEXT")
    private String shippingAddress;

    @Column(columnDefinition = "TEXT")
    private String billingAddress;

    @Column(nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();

    private Instant completedAt;

    public void addSubOrder(VendorSubOrder subOrder) {
        vendorSubOrders.add(subOrder);
        subOrder.setOrder(this);
    }
}
