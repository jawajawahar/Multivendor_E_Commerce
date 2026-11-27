package com.hashnate.marketplace.dispute.repository;

import com.hashnate.marketplace.common.enums.DisputeStatus;
import com.hashnate.marketplace.dispute.entity.Dispute;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface DisputeRepository extends JpaRepository<Dispute, Long> {

    @EntityGraph(attributePaths = {"evidenceUrls"})
    Optional<Dispute> findByDisputeNumber(String disputeNumber);

    @EntityGraph(attributePaths = {"evidenceUrls"})
    Page<Dispute> findByVendorId(Long vendorId, Pageable pageable);

    @EntityGraph(attributePaths = {"evidenceUrls"})
    Page<Dispute> findByCustomerId(Long customerId, Pageable pageable);

    Page<Dispute> findByStatus(DisputeStatus status, Pageable pageable);

    long countByVendorId(Long vendorId);

    long countByVendorIdAndStatus(Long vendorId, DisputeStatus status);
}
