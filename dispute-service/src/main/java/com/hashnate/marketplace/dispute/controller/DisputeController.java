package com.hashnate.marketplace.dispute.controller;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.common.dto.DisputeDto;
import com.hashnate.marketplace.common.enums.DisputeStatus;
import com.hashnate.marketplace.common.enums.DisputeType;
import com.hashnate.marketplace.dispute.service.DisputeService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/disputes")
@RequiredArgsConstructor
public class DisputeController {

    private final DisputeService disputeService;

    @Data
    public static class OpenDisputeRequest {
        private Long orderId;
        private Long orderItemId;
        private Long vendorId;
        private Long customerId;
        private DisputeType disputeType;
        private String reason;
        private String description;
        private BigDecimal disputedAmount;
        private List<String> evidenceUrls;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<DisputeDto>> openDispute(@RequestBody OpenDisputeRequest req) {
        DisputeDto dispute = disputeService.openDispute(
                req.getOrderId(),
                req.getOrderItemId(),
                req.getVendorId(),
                req.getCustomerId(),
                req.getDisputeType(),
                req.getReason(),
                req.getDescription(),
                req.getDisputedAmount(),
                req.getEvidenceUrls()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(dispute, "Dispute opened successfully. Payout placed on hold."));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<DisputeDto>> getDisputeById(@PathVariable("id") Long id) {
        return ResponseEntity.ok(ApiResponse.ok(disputeService.getDisputeById(id)));
    }

    @GetMapping("/number/{disputeNumber}")
    public ResponseEntity<ApiResponse<DisputeDto>> getDisputeByNumber(@PathVariable("disputeNumber") String disputeNumber) {
        return ResponseEntity.ok(ApiResponse.ok(disputeService.getDisputeByNumber(disputeNumber)));
    }

    @GetMapping("/vendor/{vendorId}")
    public ResponseEntity<ApiResponse<Page<DisputeDto>>> getVendorDisputes(
            @PathVariable("vendorId") Long vendorId,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(disputeService.getVendorDisputes(vendorId, PageRequest.of(page, size))));
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<ApiResponse<Page<DisputeDto>>> getCustomerDisputes(
            @PathVariable("customerId") Long customerId,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(disputeService.getCustomerDisputes(customerId, PageRequest.of(page, size))));
    }

    @PostMapping("/{id}/respond")
    public ResponseEntity<ApiResponse<DisputeDto>> vendorRespond(
            @PathVariable("id") Long id,
            @RequestParam("response") String response) {
        return ResponseEntity.ok(ApiResponse.ok(disputeService.vendorRespond(id, response), "Vendor response recorded"));
    }

    @PostMapping("/{id}/escalate")
    public ResponseEntity<ApiResponse<DisputeDto>> escalate(@PathVariable("id") Long id) {
        return ResponseEntity.ok(ApiResponse.ok(disputeService.escalateToAdmin(id), "Dispute escalated to Marketplace Admin"));
    }

    @PostMapping("/{id}/resolve")
    public ResponseEntity<ApiResponse<DisputeDto>> resolve(
            @PathVariable("id") Long id,
            @RequestParam("status") DisputeStatus status,
            @RequestParam("notes") String notes) {
        return ResponseEntity.ok(ApiResponse.ok(disputeService.resolveDispute(id, status, notes), "Dispute resolution applied"));
    }
}
