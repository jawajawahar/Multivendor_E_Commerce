package com.hashnate.marketplace.common.dto;

import com.hashnate.marketplace.common.enums.KycStatus;
import com.hashnate.marketplace.common.enums.PayoutSchedule;
import com.hashnate.marketplace.common.enums.VendorStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VendorDto {
    private Long id;
    private Long ownerUserId;
    private String storeName;
    private String storeSlug;
    private String businessEmail;
    private String businessPhone;
    private String description;
    private String logoUrl;
    private String bannerUrl;
    private VendorStatus status;
    private KycStatus kycStatus;
    private BigDecimal commissionRatePercentage;
    private PayoutSchedule payoutSchedule;
    private Double averageRating;
    private Integer totalReviews;
    private Double disputeRate;
    private boolean platformOwned;
}
