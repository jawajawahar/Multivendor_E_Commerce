package com.hashnate.marketplace.common.dto;

import com.hashnate.marketplace.common.enums.OrderStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderDto {
    private Long id;
    private String orderNumber;
    private Long customerId;
    private String customerEmail;
    private String customerName;
    private OrderStatus overallStatus;
    private List<VendorSubOrderDto> vendorSubOrders;
    private BigDecimal totalItemsAmount;
    private BigDecimal totalShippingAmount;
    private BigDecimal totalTaxAmount;
    private BigDecimal totalDiscountAmount;
    private BigDecimal grandTotal;
    private String shippingAddress;
    private String billingAddress;
    private Instant createdAt;
    private Instant completedAt;
}
