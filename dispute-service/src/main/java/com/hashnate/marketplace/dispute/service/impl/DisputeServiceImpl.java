package com.hashnate.marketplace.dispute.service.impl;

import com.hashnate.marketplace.common.dto.DisputeDto;
import com.hashnate.marketplace.common.enums.DisputeStatus;
import com.hashnate.marketplace.common.enums.DisputeType;
import com.hashnate.marketplace.common.exception.ResourceNotFoundException;
import com.hashnate.marketplace.dispute.entity.Dispute;
import com.hashnate.marketplace.dispute.repository.DisputeRepository;
import com.hashnate.marketplace.dispute.service.DisputeService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
public class DisputeServiceImpl implements DisputeService {

    private final DisputeRepository disputeRepository;

    @Override
    @Transactional
    public DisputeDto openDispute(Long orderId, Long orderItemId, Long vendorId, Long customerId,
                                  DisputeType type, String reason, String description, BigDecimal amount,
                                  List<String> evidenceUrls) {
        String disputeNumber = "DISP-" + System.currentTimeMillis();

        Dispute dispute = Dispute.builder()
                .disputeNumber(disputeNumber)
                .orderId(orderId)
                .orderItemId(orderItemId)
                .vendorId(vendorId)
                .customerId(customerId)
                .disputeType(type)
                .status(DisputeStatus.OPENED)
                .reason(reason)
                .customerDescription(description)
                .disputedAmount(amount)
                .payoutHeld(true) // Automatically holds payout per proposal Section 11.3
                .evidenceUrls(evidenceUrls != null ? evidenceUrls : new ArrayList<>())
                .build();

        Dispute saved = disputeRepository.save(dispute);
        return mapToDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public DisputeDto getDisputeById(Long id) {
        return disputeRepository.findById(id)
                .map(this::mapToDto)
                .orElseThrow(() -> new ResourceNotFoundException("Dispute", id));
    }

    @Override
    @Transactional(readOnly = true)
    public DisputeDto getDisputeByNumber(String disputeNumber) {
        return disputeRepository.findByDisputeNumber(disputeNumber)
                .map(this::mapToDto)
                .orElseThrow(() -> new ResourceNotFoundException("Dispute Number", disputeNumber));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<DisputeDto> getVendorDisputes(Long vendorId, Pageable pageable) {
        return disputeRepository.findByVendorId(vendorId, pageable).map(this::mapToDto);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<DisputeDto> getCustomerDisputes(Long customerId, Pageable pageable) {
        return disputeRepository.findByCustomerId(customerId, pageable).map(this::mapToDto);
    }

    @Override
    @Transactional
    public DisputeDto vendorRespond(Long disputeId, String responseText) {
        Dispute dispute = disputeRepository.findById(disputeId)
                .orElseThrow(() -> new ResourceNotFoundException("Dispute", disputeId));
        dispute.setVendorResponse(responseText);
        dispute.setStatus(DisputeStatus.VENDOR_RESPONDED);
        return mapToDto(disputeRepository.save(dispute));
    }

    @Override
    @Transactional
    public DisputeDto escalateToAdmin(Long disputeId) {
        Dispute dispute = disputeRepository.findById(disputeId)
                .orElseThrow(() -> new ResourceNotFoundException("Dispute", disputeId));
        dispute.setStatus(DisputeStatus.ESCALATED_TO_ADMIN);
        return mapToDto(disputeRepository.save(dispute));
    }

    @Override
    @Transactional
    public DisputeDto resolveDispute(Long disputeId, DisputeStatus finalStatus, String adminNotes) {
        Dispute dispute = disputeRepository.findById(disputeId)
                .orElseThrow(() -> new ResourceNotFoundException("Dispute", disputeId));
        dispute.setStatus(finalStatus);
        dispute.setAdminDecisionNotes(adminNotes);
        dispute.setResolvedAt(Instant.now());
        if (finalStatus == DisputeStatus.RESOLVED_SELLER_FAVORED || finalStatus == DisputeStatus.REJECTED) {
            dispute.setPayoutHeld(false);
        }
        return mapToDto(disputeRepository.save(dispute));
    }

    private DisputeDto mapToDto(Dispute d) {
        return DisputeDto.builder()
                .id(d.getId())
                .disputeNumber(d.getDisputeNumber())
                .orderId(d.getOrderId())
                .orderItemId(d.getOrderItemId())
                .vendorId(d.getVendorId())
                .customerId(d.getCustomerId())
                .disputeType(d.getDisputeType())
                .status(d.getStatus())
                .reason(d.getReason())
                .customerDescription(d.getCustomerDescription())
                .vendorResponse(d.getVendorResponse())
                .adminDecisionNotes(d.getAdminDecisionNotes())
                .disputedAmount(d.getDisputedAmount())
                .payoutHeld(d.isPayoutHeld())
                .evidenceUrls(d.getEvidenceUrls())
                .createdAt(d.getCreatedAt())
                .resolvedAt(d.getResolvedAt())
                .build();
    }
}
