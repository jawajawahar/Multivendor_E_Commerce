package com.hashnate.marketplace.cart.controller;

import com.hashnate.marketplace.cart.service.CartService;
import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.common.dto.CartDto;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;

@RestController
@RequestMapping("/api/v1/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartService cartService;

    @Data
    public static class AddItemRequest {
        private Long customerId;
        private Long productId;
        private Long vendorId;
        private String name;
        private String sku;
        private String imageUrl;
        private int quantity;
        private BigDecimal unitPrice;
    }

    @GetMapping("/{customerId}")
    public ResponseEntity<ApiResponse<CartDto>> getCart(@PathVariable("customerId") Long customerId) {
        return ResponseEntity.ok(ApiResponse.ok(cartService.getCart(customerId)));
    }

    @PostMapping("/items")
    public ResponseEntity<ApiResponse<CartDto>> addItem(@RequestBody AddItemRequest req) {
        CartDto updated = cartService.addItem(
                req.getCustomerId(),
                req.getProductId(),
                req.getVendorId(),
                req.getName(),
                req.getSku(),
                req.getImageUrl(),
                req.getQuantity(),
                req.getUnitPrice()
        );
        return ResponseEntity.ok(ApiResponse.ok(updated, "Item added to multi-vendor cart"));
    }

    @PutMapping("/items/{itemId}")
    public ResponseEntity<ApiResponse<CartDto>> updateQuantity(
            @PathVariable("itemId") Long itemId,
            @RequestParam("customerId") Long customerId,
            @RequestParam("quantity") int quantity) {
        return ResponseEntity.ok(ApiResponse.ok(cartService.updateQuantity(customerId, itemId, quantity)));
    }

    @DeleteMapping("/items/{itemId}")
    public ResponseEntity<ApiResponse<CartDto>> removeItem(
            @PathVariable("itemId") Long itemId,
            @RequestParam("customerId") Long customerId) {
        return ResponseEntity.ok(ApiResponse.ok(cartService.removeItem(customerId, itemId)));
    }

    @DeleteMapping("/{customerId}/clear")
    public ResponseEntity<ApiResponse<Void>> clearCart(@PathVariable("customerId") Long customerId) {
        cartService.clearCart(customerId);
        return ResponseEntity.ok(ApiResponse.ok(null, "Cart cleared successfully"));
    }
}
