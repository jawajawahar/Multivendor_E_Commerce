package com.hashnate.marketplace.product.client;

import com.hashnate.marketplace.common.dto.ApiResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "order-fulfilment-service")
public interface OrderClient {

    @GetMapping("/api/v1/orders/verify-purchase")
    ApiResponse<Boolean> verifyPurchase(
            @RequestParam("customerId") Long customerId,
            @RequestParam("productId") Long productId);
}
