package com.hashnate.marketplace.vendor.controller;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.common.dto.VendorDto;
import com.hashnate.marketplace.common.enums.KycStatus;
import com.hashnate.marketplace.common.enums.VendorStatus;
import com.hashnate.marketplace.vendor.service.VendorService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/v1/vendors")
@RequiredArgsConstructor
public class VendorController {

    private final VendorService vendorService;

    @Data
    public static class VendorRegistrationRequest {
        private Long ownerUserId;
        private String storeName;
        private String email;
        private String phone;
        private String description;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<VendorDto>> register(@RequestBody VendorRegistrationRequest request) {
        VendorDto created = vendorService.registerVendor(
                request.getOwnerUserId(),
                request.getStoreName(),
                request.getEmail(),
                request.getPhone(),
                request.getDescription()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(created, "Vendor application submitted successfully"));
    }

    @Data
    public static class PlatformStoreRequest {
        private String storeName;
        private String email;
        private String description;
    }

    @GetMapping("/platform-store")
    public ResponseEntity<ApiResponse<VendorDto>> getPlatformStore() {
        return ResponseEntity.ok(ApiResponse.ok(vendorService.getPlatformStore()));
    }

    @PostMapping("/platform-store/ensure")
    public ResponseEntity<ApiResponse<VendorDto>> ensurePlatformStore(
            @RequestHeader(value = "X-User-Id", required = false) Long userId,
            @RequestHeader(value = "X-User-Email", required = false) String userEmail,
            @RequestBody(required = false) PlatformStoreRequest request) {
        String name = request != null ? request.getStoreName() : null;
        String email = request != null && request.getEmail() != null ? request.getEmail() : userEmail;
        String desc = request != null ? request.getDescription() : null;
        VendorDto store = vendorService.ensurePlatformStore(userId != null ? userId : 1L, name, email, desc);
        return ResponseEntity.ok(ApiResponse.ok(store, "Platform official store ready"));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<VendorDto>> getVendorById(@PathVariable("id") Long id) {
        VendorDto vendor = vendorService.getVendorById(id);
        return ResponseEntity.ok(ApiResponse.ok(vendor));
    }

    @GetMapping("/slug/{slug}")
    public ResponseEntity<ApiResponse<VendorDto>> getVendorBySlug(@PathVariable("slug") String slug) {
        VendorDto vendor = vendorService.getVendorBySlug(slug);
        return ResponseEntity.ok(ApiResponse.ok(vendor));
    }

    @GetMapping("/owner/{ownerUserId}")
    public ResponseEntity<ApiResponse<VendorDto>> getVendorByOwner(@PathVariable("ownerUserId") Long ownerUserId) {
        VendorDto vendor = vendorService.getVendorByOwner(ownerUserId);
        return ResponseEntity.ok(ApiResponse.ok(vendor));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Page<VendorDto>>> getVendors(
            @RequestParam(name = "status", defaultValue = "ACTIVE") VendorStatus status,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "20") int size) {
        Page<VendorDto> vendors = vendorService.getVendorsByStatus(status, PageRequest.of(page, size));
        return ResponseEntity.ok(ApiResponse.ok(vendors));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<ApiResponse<VendorDto>> updateStatus(
            @PathVariable("id") Long id,
            @RequestParam("status") VendorStatus status) {
        VendorDto updated = vendorService.updateVendorStatus(id, status);
        return ResponseEntity.ok(ApiResponse.ok(updated, "Vendor status updated"));
    }

    @PatchMapping("/{id}/kyc")
    public ResponseEntity<ApiResponse<VendorDto>> updateKyc(
            @PathVariable("id") Long id,
            @RequestParam("status") KycStatus status) {
        VendorDto updated = vendorService.updateKycStatus(id, status);
        return ResponseEntity.ok(ApiResponse.ok(updated, "KYC status updated"));
    }

    @PatchMapping("/{id}/commission")
    public ResponseEntity<ApiResponse<VendorDto>> updateCommission(
            @PathVariable("id") Long id,
            @RequestParam("rate") BigDecimal rate) {
        VendorDto updated = vendorService.updateCommissionRate(id, rate);
        return ResponseEntity.ok(ApiResponse.ok(updated, "Commission rate updated"));
    }
}
