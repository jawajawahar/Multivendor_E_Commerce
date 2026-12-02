package com.hashnate.marketplace.vendor.service.impl;

import com.hashnate.marketplace.common.dto.VendorDto;
import com.hashnate.marketplace.common.enums.KycStatus;
import com.hashnate.marketplace.common.enums.VendorStatus;
import com.hashnate.marketplace.common.exception.MarketplaceException;
import com.hashnate.marketplace.common.exception.ResourceNotFoundException;
import com.hashnate.marketplace.vendor.entity.Vendor;
import com.hashnate.marketplace.vendor.repository.VendorRepository;
import com.hashnate.marketplace.vendor.service.VendorEmailService;
import com.hashnate.marketplace.vendor.service.VendorService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class VendorServiceImpl implements VendorService {

    private final VendorRepository vendorRepository;
    private final VendorEmailService vendorEmailService;

    @Override
    @Transactional
    public VendorDto registerVendor(Long ownerUserId, String storeName, String email, String phone, String description) {
        String slug = generateSlug(storeName);
        if (vendorRepository.existsByStoreSlug(slug)) {
            slug = slug + "-" + System.currentTimeMillis() % 10000;
        }

        Vendor vendor = Vendor.builder()
                .ownerUserId(ownerUserId)
                .storeName(storeName)
                .storeSlug(slug)
                .businessEmail(email.toLowerCase().trim())
                .businessPhone(phone)
                .description(description)
                .status(VendorStatus.PENDING_APPROVAL)
                .kycStatus(KycStatus.PENDING_REVIEW)
                .build();

        Vendor saved = vendorRepository.save(vendor);
        VendorDto dto = mapToDto(saved);
        vendorEmailService.sendNewApplicationNotification(dto);
        return dto;
    }

    @Override
    @Transactional(readOnly = true)
    public VendorDto getVendorById(Long vendorId) {
        return vendorRepository.findById(vendorId)
                .map(this::mapToDto)
                .orElseThrow(() -> new ResourceNotFoundException("Vendor", vendorId));
    }

    @Override
    @Transactional(readOnly = true)
    public VendorDto getVendorBySlug(String slug) {
        return vendorRepository.findByStoreSlug(slug.toLowerCase().trim())
                .map(this::mapToDto)
                .orElseThrow(() -> new ResourceNotFoundException("Vendor Slug", slug));
    }

    @Override
    @Transactional(readOnly = true)
    public VendorDto getVendorByOwner(Long ownerUserId) {
        return vendorRepository.findByOwnerUserId(ownerUserId)
                .map(this::mapToDto)
                .orElseThrow(() -> new ResourceNotFoundException("Vendor for Owner ID", ownerUserId));
    }

    @Override
    @Transactional(readOnly = true)
    public Page<VendorDto> getVendorsByStatus(VendorStatus status, Pageable pageable) {
        return vendorRepository.findByStatus(status, pageable).map(this::mapToDto);
    }

    @Override
    @Transactional
    public VendorDto updateVendorStatus(Long vendorId, VendorStatus status) {
        Vendor vendor = vendorRepository.findById(vendorId)
                .orElseThrow(() -> new ResourceNotFoundException("Vendor", vendorId));
        vendor.setStatus(status);
        return mapToDto(vendorRepository.save(vendor));
    }

    @Override
    @Transactional
    public VendorDto updateKycStatus(Long vendorId, KycStatus kycStatus) {
        Vendor vendor = vendorRepository.findById(vendorId)
                .orElseThrow(() -> new ResourceNotFoundException("Vendor", vendorId));
        vendor.setKycStatus(kycStatus);
        if (kycStatus == KycStatus.APPROVED && vendor.getStatus() == VendorStatus.PENDING_APPROVAL) {
            vendor.setStatus(VendorStatus.VERIFIED);
        }
        return mapToDto(vendorRepository.save(vendor));
    }

    @Override
    @Transactional
    public VendorDto updateCommissionRate(Long vendorId, BigDecimal ratePercentage) {
        if (ratePercentage.compareTo(BigDecimal.ZERO) < 0 || ratePercentage.compareTo(new BigDecimal("100.00")) > 0) {
            throw new MarketplaceException("Commission rate must be between 0% and 100%", "INVALID_COMMISSION_RATE");
        }
        Vendor vendor = vendorRepository.findById(vendorId)
                .orElseThrow(() -> new ResourceNotFoundException("Vendor", vendorId));
        vendor.setCommissionRatePercentage(ratePercentage);
        return mapToDto(vendorRepository.save(vendor));
    }

    @Override
    @Transactional(readOnly = true)
    public VendorDto getPlatformStore() {
        return vendorRepository.findFirstByPlatformOwnedTrue()
                .map(this::mapToDto)
                .orElseThrow(() -> new ResourceNotFoundException("Platform Official Store", "platformOwned"));
    }

    @Override
    @Transactional
    public VendorDto ensurePlatformStore(Long ownerUserId, String storeName, String email, String description) {
        return vendorRepository.findFirstByPlatformOwnedTrue()
                .map(this::mapToDto)
                .orElseGet(() -> {
                    String resolvedName = (storeName != null && !storeName.trim().isEmpty())
                            ? storeName.trim()
                            : "Hashnate Official";
                    String resolvedEmail = (email != null && !email.trim().isEmpty())
                            ? email.trim().toLowerCase(Locale.ROOT)
                            : "official@hashnate.com";
                    String resolvedDesc = (description != null && !description.trim().isEmpty())
                            ? description.trim()
                            : "Official direct store operated by Hashnate Marketplace.";

                    String baseSlug = generateSlug(resolvedName);
                    if (baseSlug.isEmpty()) baseSlug = "hashnate-official";
                    String slug = baseSlug;
                    int suffix = 2;
                    while (vendorRepository.existsByStoreSlug(slug)) {
                        slug = baseSlug + "-" + suffix++;
                    }

                    Vendor platformStore = Vendor.builder()
                            .ownerUserId(ownerUserId != null ? ownerUserId : 1L)
                            .storeName(resolvedName)
                            .storeSlug(slug)
                            .businessEmail(resolvedEmail)
                            .description(resolvedDesc)
                            .status(VendorStatus.ACTIVE)
                            .kycStatus(KycStatus.APPROVED)
                            .commissionRatePercentage(BigDecimal.ZERO)
                            .platformOwned(true)
                            .build();

                    return mapToDto(vendorRepository.save(platformStore));
                });
    }

    private String generateSlug(String input) {
        return input.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9\\s]", "")
                .replaceAll("\\s+", "-");
    }

    private VendorDto mapToDto(Vendor v) {
        return VendorDto.builder()
                .id(v.getId())
                .ownerUserId(v.getOwnerUserId())
                .storeName(v.getStoreName())
                .storeSlug(v.getStoreSlug())
                .businessEmail(v.getBusinessEmail())
                .businessPhone(v.getBusinessPhone())
                .description(v.getDescription())
                .logoUrl(v.getLogoUrl())
                .bannerUrl(v.getBannerUrl())
                .status(v.getStatus())
                .kycStatus(v.getKycStatus())
                .commissionRatePercentage(v.getCommissionRatePercentage())
                .payoutSchedule(v.getPayoutSchedule())
                .averageRating(v.getAverageRating())
                .totalReviews(v.getTotalReviews())
                .disputeRate(v.getDisputeRate())
                .platformOwned(v.isPlatformOwned())
                .build();
    }
}
