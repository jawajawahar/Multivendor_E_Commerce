package com.hashnate.marketplace.common.dto;

import com.hashnate.marketplace.common.enums.DisputeStatus;
import com.hashnate.marketplace.common.enums.DisputeType;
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
public class DisputeDto {
    private Long id;
    private String disputeNumber;
    private Long orderId;
    private Long orderItemId;
    private Long vendorId;
    private Long customerId;
    private DisputeType disputeType;
    private DisputeStatus status;
    private String reason;
    private String customerDescription;
    private String vendorResponse;
    private String adminDecisionNotes;
    private BigDecimal disputedAmount;
    private boolean payoutHeld;
    private List<String> evidenceUrls;
    private Instant createdAt;
    private Instant resolvedAt;
}
