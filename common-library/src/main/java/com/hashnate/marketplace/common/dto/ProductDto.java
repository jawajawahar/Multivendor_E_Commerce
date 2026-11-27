package com.hashnate.marketplace.common.dto;

import com.hashnate.marketplace.common.enums.ProductStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProductDto {
    private Long id;
    private Long vendorId;
    private String vendorStoreName;
    private Long categoryId;
    private String categoryName;
    private String name;
    private String slug;
    private String sku;
    private String description;
    private BigDecimal price;
    private BigDecimal compareAtPrice;
    private ProductStatus status;
    private List<String> imageUrls;
    private Integer availableStock;
    private Double averageRating;
    private Integer reviewCount;
    private BigDecimal commissionRate;
}
