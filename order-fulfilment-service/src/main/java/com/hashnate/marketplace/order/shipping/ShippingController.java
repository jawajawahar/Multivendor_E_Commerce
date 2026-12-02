package com.hashnate.marketplace.order.shipping;

import com.hashnate.marketplace.common.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping({"/api/v1/shipping", "/api/v1/orders/shipping"})
@RequiredArgsConstructor
public class ShippingController {

    private final ShippingService shippingService;

    @GetMapping("/rules")
    public ResponseEntity<ApiResponse<ShippingDto.ShippingRulesDto>> getRules() {
        return ResponseEntity.ok(ApiResponse.ok(shippingService.getShippingRules()));
    }

    @PostMapping("/rules")
    public ResponseEntity<ApiResponse<ShippingDto.ShippingRulesDto>> updateRules(@RequestBody ShippingDto.ShippingRulesDto dto) {
        return ResponseEntity.ok(ApiResponse.ok(shippingService.updateShippingRules(dto), "Shipping rules updated successfully"));
    }

    @PostMapping("/book-pickup")
    public ResponseEntity<ApiResponse<ShippingDto.BookPickupResponse>> bookPickup(@RequestBody ShippingDto.BookPickupRequest request) {
        ShippingDto.BookPickupResponse response = shippingService.bookCourierPickup(request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Courier pickup booked. AWB waybill generated."));
    }

    @GetMapping("/consignments")
    public ResponseEntity<ApiResponse<List<ShippingDto.ConsignmentDto>>> getConsignments() {
        return ResponseEntity.ok(ApiResponse.ok(shippingService.getLiveConsignments()));
    }

    @PostMapping("/webhook")
    public ResponseEntity<ApiResponse<Boolean>> handleWebhook(@RequestBody ShippingDto.ShippingWebhookRequest request) {
        boolean updated = shippingService.processCarrierWebhook(request);
        return ResponseEntity.ok(ApiResponse.ok(updated, updated ? "Consignment status synced from carrier" : "Webhook processed"));
    }
}
