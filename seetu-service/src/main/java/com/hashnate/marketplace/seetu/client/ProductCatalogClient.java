package com.hashnate.marketplace.seetu.client;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.common.dto.ProductDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(name = "product-catalog-service")
public interface ProductCatalogClient {

    @GetMapping("/api/v1/products/{id}")
    ApiResponse<ProductDto> getProduct(@PathVariable("id") Long id);
}
