package com.hashnate.marketplace.payment.service;

import com.hashnate.marketplace.common.dto.PaymentRequestDto;
import com.hashnate.marketplace.common.dto.PaymentResponseDto;
import com.hashnate.marketplace.common.dto.SettlementDto;
import com.hashnate.marketplace.payment.entity.FinancialLedgerEntry;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.util.List;

public interface PaymentSettlementService {
    PaymentResponseDto processPayment(PaymentRequestDto request);
    PaymentResponseDto getPaymentByOrderId(Long orderId);
    List<PaymentResponseDto> getAllPayments();

    // Financial Ledger & Accounting
    void recordLedgerEntry(Long vendorId, Long orderId, Long subOrderId, String entryType, BigDecimal amount, String notes);
    List<FinancialLedgerEntry> getVendorLedger(Long vendorId);

    // Settlement & Payout Cycles
    SettlementDto generateSettlement(Long vendorId, BigDecimal grossSales, BigDecimal commission, BigDecimal shipping, BigDecimal refunds);
    SettlementDto approveSettlement(Long settlementId);
    SettlementDto markSettlementPaid(Long settlementId, String bankReference);
    Page<SettlementDto> getVendorSettlements(Long vendorId, Pageable pageable);
    List<SettlementDto> getAllSettlements();
}
