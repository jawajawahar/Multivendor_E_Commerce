package com.hashnate.marketplace.common.dto;

import com.hashnate.marketplace.common.enums.SettlementStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SettlementDto {
    private Long id;
    private Long vendorId;
    private String statementNumber;
    private BigDecimal grossSales;
    private BigDecimal marketplaceCommission;
    private BigDecimal shippingDeduction;
    private BigDecimal refundsAdjustment;
    private BigDecimal netPayoutAmount;
    private SettlementStatus status;
    private String bankReference;
    private Instant periodStart;
    private Instant periodEnd;
    private Instant approvedAt;
    private Instant paidAt;
}
