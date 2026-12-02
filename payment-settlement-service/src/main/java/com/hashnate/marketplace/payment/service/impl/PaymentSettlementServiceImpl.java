package com.hashnate.marketplace.payment.service.impl;

import com.hashnate.marketplace.common.dto.PaymentRequestDto;
import com.hashnate.marketplace.common.dto.PaymentResponseDto;
import com.hashnate.marketplace.common.dto.SettlementDto;
import com.hashnate.marketplace.common.enums.PaymentStatus;
import com.hashnate.marketplace.common.enums.SettlementStatus;
import com.hashnate.marketplace.common.exception.ResourceNotFoundException;
import com.hashnate.marketplace.payment.entity.FinancialLedgerEntry;
import com.hashnate.marketplace.payment.entity.PaymentTransaction;
import com.hashnate.marketplace.payment.entity.SettlementStatement;
import com.hashnate.marketplace.payment.repository.FinancialLedgerRepository;
import com.hashnate.marketplace.payment.repository.PaymentTransactionRepository;
import com.hashnate.marketplace.payment.repository.SettlementStatementRepository;
import com.hashnate.marketplace.payment.service.PaymentSettlementService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PaymentSettlementServiceImpl implements PaymentSettlementService {

    private final PaymentTransactionRepository paymentRepository;
    private final FinancialLedgerRepository ledgerRepository;
    private final SettlementStatementRepository settlementRepository;

    @Override
    @Transactional
    public PaymentResponseDto processPayment(PaymentRequestDto request) {
        String txId = "TX-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase();

        PaymentTransaction transaction = PaymentTransaction.builder()
                .transactionId(txId)
                .orderId(request.getOrderId())
                .orderNumber(request.getOrderNumber())
                .customerId(request.getCustomerId())
                .amount(request.getAmount())
                .currency(request.getCurrency() != null ? request.getCurrency() : "LKR")
                .status(PaymentStatus.CAPTURED)
                .paymentProvider(request.getPaymentMethod() != null ? request.getPaymentMethod() : "CARD_GATEWAY")
                .providerReference("REF-" + System.currentTimeMillis())
                .build();

        PaymentTransaction saved = paymentRepository.save(transaction);
        return mapToPaymentDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentResponseDto getPaymentByOrderId(Long orderId) {
        return paymentRepository.findByOrderId(orderId)
                .map(this::mapToPaymentDto)
                .orElseThrow(() -> new ResourceNotFoundException("Payment for order", orderId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentResponseDto> getAllPayments() {
        return paymentRepository.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "processedAt"))
                .stream()
                .map(this::mapToPaymentDto)
                .toList();
    }

    @Override
    @Transactional
    public void recordLedgerEntry(Long vendorId, Long orderId, Long subOrderId, String entryType, BigDecimal amount, String notes) {
        FinancialLedgerEntry entry = FinancialLedgerEntry.builder()
                .vendorId(vendorId)
                .orderId(orderId)
                .subOrderId(subOrderId)
                .entryType(entryType)
                .amount(amount)
                .notes(notes)
                .build();
        ledgerRepository.save(entry);
    }

    @Override
    @Transactional(readOnly = true)
    public List<FinancialLedgerEntry> getVendorLedger(Long vendorId) {
        return ledgerRepository.findByVendorIdOrderByCreatedAtDesc(vendorId);
    }

    @Override
    @Transactional
    public SettlementDto generateSettlement(Long vendorId, BigDecimal grossSales, BigDecimal commission,
                                           BigDecimal shipping, BigDecimal refunds) {
        BigDecimal net = grossSales.subtract(commission).subtract(refunds).add(shipping);
        String statementNumber = "STMT-" + vendorId + "-" + System.currentTimeMillis();

        SettlementStatement stmt = SettlementStatement.builder()
                .statementNumber(statementNumber)
                .vendorId(vendorId)
                .grossSales(grossSales)
                .marketplaceCommission(commission)
                .shippingDeduction(shipping)
                .refundsAdjustment(refunds)
                .netPayoutAmount(net)
                .status(SettlementStatus.STATEMENT_GENERATED)
                .periodStart(Instant.now().minusSeconds(86400 * 14))
                .periodEnd(Instant.now())
                .build();

        SettlementStatement saved = settlementRepository.save(stmt);
        return mapToSettlementDto(saved);
    }

    @Override
    @Transactional
    public SettlementDto approveSettlement(Long settlementId) {
        SettlementStatement stmt = settlementRepository.findById(settlementId)
                .orElseThrow(() -> new ResourceNotFoundException("Settlement", settlementId));
        stmt.setStatus(SettlementStatus.FINANCE_APPROVED);
        stmt.setApprovedAt(Instant.now());
        return mapToSettlementDto(settlementRepository.save(stmt));
    }

    @Override
    @Transactional
    public SettlementDto markSettlementPaid(Long settlementId, String bankReference) {
        SettlementStatement stmt = settlementRepository.findById(settlementId)
                .orElseThrow(() -> new ResourceNotFoundException("Settlement", settlementId));
        stmt.setStatus(SettlementStatus.SETTLED);
        stmt.setBankReference(bankReference);
        stmt.setPaidAt(Instant.now());

        recordLedgerEntry(stmt.getVendorId(), null, null, "PAYOUT_DEBIT", stmt.getNetPayoutAmount(), "Bank Payout Ref: " + bankReference);

        return mapToSettlementDto(settlementRepository.save(stmt));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<SettlementDto> getVendorSettlements(Long vendorId, Pageable pageable) {
        return settlementRepository.findByVendorIdOrderByPeriodEndDesc(vendorId, pageable)
                .map(this::mapToSettlementDto);
    }

    @Override
    @Transactional(readOnly = true)
    public List<SettlementDto> getAllSettlements() {
        return settlementRepository.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(this::mapToSettlementDto)
                .toList();
    }

    private PaymentResponseDto mapToPaymentDto(PaymentTransaction p) {
        return PaymentResponseDto.builder()
                .transactionId(p.getTransactionId())
                .orderId(p.getOrderId())
                .amount(p.getAmount())
                .currency(p.getCurrency())
                .status(p.getStatus())
                .paymentProvider(p.getPaymentProvider())
                .providerReference(p.getProviderReference())
                .processedAt(p.getProcessedAt())
                .build();
    }

    private SettlementDto mapToSettlementDto(SettlementStatement s) {
        return SettlementDto.builder()
                .id(s.getId())
                .vendorId(s.getVendorId())
                .statementNumber(s.getStatementNumber())
                .grossSales(s.getGrossSales())
                .marketplaceCommission(s.getMarketplaceCommission())
                .shippingDeduction(s.getShippingDeduction())
                .refundsAdjustment(s.getRefundsAdjustment())
                .netPayoutAmount(s.getNetPayoutAmount())
                .status(s.getStatus())
                .bankReference(s.getBankReference())
                .periodStart(s.getPeriodStart())
                .periodEnd(s.getPeriodEnd())
                .approvedAt(s.getApprovedAt())
                .paidAt(s.getPaidAt())
                .build();
    }
}
