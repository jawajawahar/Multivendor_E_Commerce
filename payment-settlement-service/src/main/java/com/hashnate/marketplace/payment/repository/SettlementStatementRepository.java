package com.hashnate.marketplace.payment.repository;

import com.hashnate.marketplace.common.enums.SettlementStatus;
import com.hashnate.marketplace.payment.entity.SettlementStatement;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SettlementStatementRepository extends JpaRepository<SettlementStatement, Long> {
    Optional<SettlementStatement> findByStatementNumber(String statementNumber);
    Page<SettlementStatement> findByVendorIdOrderByPeriodEndDesc(Long vendorId, Pageable pageable);
    Page<SettlementStatement> findByStatus(SettlementStatus status, Pageable pageable);
}
