package com.hashnate.marketplace.inventory.controller;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.inventory.entity.InventoryItem;
import com.hashnate.marketplace.inventory.service.InventoryService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/inventory")
@RequiredArgsConstructor
public class InventoryController {

    private final InventoryService inventoryService;

    @Data
    public static class UpdateStockRequest {
        private Long productId;
        private Long vendorId;
        private int quantity;
        private int lowStockThreshold;
    }

    @PostMapping("/update")
    public ResponseEntity<ApiResponse<InventoryItem>> updateStock(@RequestBody UpdateStockRequest request) {
        InventoryItem updated = inventoryService.setStock(
                request.getProductId(),
                request.getVendorId(),
                request.getQuantity(),
                request.getLowStockThreshold()
        );
        return ResponseEntity.ok(ApiResponse.ok(updated, "Inventory updated successfully"));
    }

    @PostMapping("/reserve")
    public ResponseEntity<ApiResponse<Boolean>> reserveStock(
            @RequestParam("productId") Long productId,
            @RequestParam("quantity") int quantity) {
        boolean reserved = inventoryService.reserveStock(productId, quantity);
        return ResponseEntity.ok(ApiResponse.ok(reserved, "Stock reserved successfully"));
    }

    @PostMapping("/release")
    public ResponseEntity<ApiResponse<Void>> releaseStock(
            @RequestParam("productId") Long productId,
            @RequestParam("quantity") int quantity) {
        inventoryService.releaseReservedStock(productId, quantity);
        return ResponseEntity.ok(ApiResponse.ok(null, "Stock released successfully"));
    }

    @PostMapping("/commit")
    public ResponseEntity<ApiResponse<Void>> commitStock(
            @RequestParam("productId") Long productId,
            @RequestParam("quantity") int quantity) {
        inventoryService.commitDeduction(productId, quantity);
        return ResponseEntity.ok(ApiResponse.ok(null, "Stock deduction committed"));
    }

    @GetMapping("/product/{productId}")
    public ResponseEntity<ApiResponse<InventoryItem>> getStock(@PathVariable("productId") Long productId) {
        return ResponseEntity.ok(ApiResponse.ok(inventoryService.getStockByProductId(productId)));
    }

    @GetMapping("/vendor/{vendorId}")
    public ResponseEntity<ApiResponse<List<InventoryItem>>> getVendorInventory(@PathVariable("vendorId") Long vendorId) {
        return ResponseEntity.ok(ApiResponse.ok(inventoryService.getVendorInventory(vendorId)));
    }

    @GetMapping("/alerts/low-stock")
    public ResponseEntity<ApiResponse<List<InventoryItem>>> getLowStockAlerts() {
        return ResponseEntity.ok(ApiResponse.ok(inventoryService.getLowStockAlerts()));
    }
}
