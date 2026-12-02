package com.hashnate.marketplace.payment.controller;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.common.dto.SettlementDto;
import com.hashnate.marketplace.payment.entity.FinancialLedgerEntry;
import com.hashnate.marketplace.payment.service.PaymentSettlementService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/settlements")
@RequiredArgsConstructor
public class SettlementController {

    private final PaymentSettlementService settlementService;

    @Data
    public static class GenerateSettlementRequest {
        private Long vendorId;
        private BigDecimal grossSales;
        private BigDecimal commission;
        private BigDecimal shipping;
        private BigDecimal refunds;
    }

    @PostMapping("/generate")
    public ResponseEntity<ApiResponse<SettlementDto>> generate(@RequestBody GenerateSettlementRequest req) {
        SettlementDto stmt = settlementService.generateSettlement(
                req.getVendorId(),
                req.getGrossSales(),
                req.getCommission(),
                req.getShipping(),
                req.getRefunds()
        );
        return ResponseEntity.ok(ApiResponse.ok(stmt, "Settlement statement generated"));
    }

    @PatchMapping("/{id}/approve")
    public ResponseEntity<ApiResponse<SettlementDto>> approve(@PathVariable("id") Long id) {
        return ResponseEntity.ok(ApiResponse.ok(settlementService.approveSettlement(id), "Settlement approved by finance"));
    }

    @PatchMapping("/{id}/pay")
    public ResponseEntity<ApiResponse<SettlementDto>> pay(
            @PathVariable("id") Long id,
            @RequestParam("bankRef") String bankRef) {
        return ResponseEntity.ok(ApiResponse.ok(settlementService.markSettlementPaid(id, bankRef), "Settlement disbursed"));
    }

    @GetMapping("/all")
    public ResponseEntity<ApiResponse<List<SettlementDto>>> getAllSettlements() {
        return ResponseEntity.ok(ApiResponse.ok(settlementService.getAllSettlements()));
    }

    @GetMapping("/vendor/{vendorId}")
    public ResponseEntity<ApiResponse<Page<SettlementDto>>> getVendorSettlements(
            @PathVariable("vendorId") Long vendorId,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "20") int size) {
        return ResponseEntity.ok(ApiResponse.ok(settlementService.getVendorSettlements(vendorId, PageRequest.of(page, size))));
    }

    @GetMapping("/vendor/{vendorId}/ledger")
    public ResponseEntity<ApiResponse<List<FinancialLedgerEntry>>> getLedger(@PathVariable("vendorId") Long vendorId) {
        return ResponseEntity.ok(ApiResponse.ok(settlementService.getVendorLedger(vendorId)));
    }
}
