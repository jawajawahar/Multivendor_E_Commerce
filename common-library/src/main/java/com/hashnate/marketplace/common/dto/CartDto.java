package com.hashnate.marketplace.common.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CartDto {
    private Long customerId;
    private List<CartItemDto> items;
    /**
     * Multi-Vendor Feature: items partitioned by Vendor ID for separate fulfillment
     */
    private Map<Long, List<CartItemDto>> vendorGroupedItems;
    private BigDecimal totalAmount;
    private BigDecimal estimatedTax;
    private BigDecimal estimatedShipping;
    private BigDecimal grandTotal;
}
