package com.hashnate.marketplace.vendor.repository;

import com.hashnate.marketplace.common.enums.VendorStatus;
import com.hashnate.marketplace.vendor.entity.Vendor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface VendorRepository extends JpaRepository<Vendor, Long> {

    Optional<Vendor> findByStoreSlug(String storeSlug);

    Optional<Vendor> findByOwnerUserId(Long ownerUserId);

    Optional<Vendor> findFirstByPlatformOwnedTrue();

    boolean existsByStoreSlug(String storeSlug);

    Page<Vendor> findByStatus(VendorStatus status, Pageable pageable);

    @Query("SELECT v.commissionRatePercentage FROM Vendor v WHERE v.id = :vendorId")
    Optional<java.math.BigDecimal> findCommissionRateById(@Param("vendorId") Long vendorId);
}
