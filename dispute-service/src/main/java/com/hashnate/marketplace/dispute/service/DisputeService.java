package com.hashnate.marketplace.dispute.service;

import com.hashnate.marketplace.common.dto.DisputeDto;
import com.hashnate.marketplace.common.enums.DisputeStatus;
import com.hashnate.marketplace.common.enums.DisputeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.util.List;

public interface DisputeService {
    DisputeDto openDispute(Long orderId, Long orderItemId, Long vendorId, Long customerId,
                           DisputeType type, String reason, String description, BigDecimal amount,
                           List<String> evidenceUrls);

    DisputeDto getDisputeById(Long id);
    DisputeDto getDisputeByNumber(String disputeNumber);
    Page<DisputeDto> getVendorDisputes(Long vendorId, Pageable pageable);
    Page<DisputeDto> getCustomerDisputes(Long customerId, Pageable pageable);

    // Workflow actions
    DisputeDto vendorRespond(Long disputeId, String responseText);
    DisputeDto escalateToAdmin(Long disputeId);
    DisputeDto resolveDispute(Long disputeId, DisputeStatus finalStatus, String adminNotes);
}
