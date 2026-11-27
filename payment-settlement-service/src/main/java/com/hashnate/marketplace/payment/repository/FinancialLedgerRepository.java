package com.hashnate.marketplace.payment.repository;

import com.hashnate.marketplace.payment.entity.FinancialLedgerEntry;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;

@Repository
public interface FinancialLedgerRepository extends JpaRepository<FinancialLedgerEntry, Long> {
    List<FinancialLedgerEntry> findByVendorIdOrderByCreatedAtDesc(Long vendorId);

    @Query("SELECT COALESCE(SUM(e.amount), 0) FROM FinancialLedgerEntry e WHERE e.vendorId = :vendorId AND e.entryType = 'SALE_CREDIT'")
    BigDecimal calculateGrossEarnings(@Param("vendorId") Long vendorId);

    @Query("SELECT COALESCE(SUM(e.amount), 0) FROM FinancialLedgerEntry e WHERE e.vendorId = :vendorId AND e.entryType = 'COMMISSION_DEBIT'")
    BigDecimal calculateTotalCommissionsPaid(@Param("vendorId") Long vendorId);
}
