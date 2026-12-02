package com.hashnate.marketplace.vendor.service;

import com.hashnate.marketplace.common.dto.VendorDto;
import com.hashnate.marketplace.common.enums.KycStatus;
import com.hashnate.marketplace.common.enums.VendorStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;

public interface VendorService {
    VendorDto registerVendor(Long ownerUserId, String storeName, String email, String phone, String description);
    VendorDto getVendorById(Long vendorId);
    VendorDto getVendorBySlug(String slug);
    VendorDto getVendorByOwner(Long ownerUserId);
    Page<VendorDto> getVendorsByStatus(VendorStatus status, Pageable pageable);
    VendorDto updateVendorStatus(Long vendorId, VendorStatus status);
    VendorDto updateKycStatus(Long vendorId, KycStatus kycStatus);
    VendorDto updateCommissionRate(Long vendorId, BigDecimal ratePercentage);
    VendorDto getPlatformStore();
    VendorDto ensurePlatformStore(Long ownerUserId, String storeName, String email, String description);
}
