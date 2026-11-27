package com.hashnate.marketplace.seetu.client;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.common.dto.OrderDto;
import com.hashnate.marketplace.common.dto.VendorSubOrderDto;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

/** Places the winner's product as a normal order, so the seller ships it from their usual Orders screen. */
@FeignClient(name = "order-fulfilment-service")
public interface OrderClient {

    record CheckoutItem(
            Long productId,
            String productName,
            String productSku,
            Long vendorId,
            int quantity,
            BigDecimal unitPrice,
            BigDecimal commissionRate
    ) {}

    record CheckoutRequest(
            Long customerId,
            String customerEmail,
            String customerName,
            String shippingAddress,
            String billingAddress,
            List<CheckoutItem> items
    ) {}

    @PostMapping("/api/v1/orders/checkout")
    ApiResponse<OrderDto> checkout(@RequestBody CheckoutRequest request);

    @PatchMapping("/api/v1/orders/sub-orders/{subOrderId}/status")
    ApiResponse<VendorSubOrderDto> updateSubOrderStatus(@PathVariable("subOrderId") Long subOrderId,
                                                        @RequestParam("status") String status);
}
