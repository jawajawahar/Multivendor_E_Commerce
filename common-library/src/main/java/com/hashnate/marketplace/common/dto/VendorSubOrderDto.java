package com.hashnate.marketplace.common.dto;

import com.hashnate.marketplace.common.enums.OrderStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Vendor-Specific Sub-Order / Fulfilment Record.
 * Enables data isolation: each vendor only accesses their own sub-orders.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VendorSubOrderDto {
    private Long id;
    private String subOrderNumber;
    private Long parentOrderId;
    private Long vendorId;
    private String vendorStoreName;
    private OrderStatus status;
    private List<OrderItemDto> items;
    private BigDecimal subTotal;
    private BigDecimal shippingAmount;
    private BigDecimal taxAmount;
    private BigDecimal discountAmount;
    private BigDecimal totalAmount;
    private BigDecimal platformCommissionTotal;
    private BigDecimal vendorNetEarnings;
    private String carrierName;
    private String trackingNumber;
    private Instant estimatedDelivery;
    private Instant dispatchedAt;
    private Instant deliveredAt;
}
