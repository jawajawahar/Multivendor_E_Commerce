package com.hashnate.marketplace.cart.service;

import com.hashnate.marketplace.common.dto.CartDto;
import com.hashnate.marketplace.common.dto.CartItemDto;

public interface CartService {
    CartDto getCart(Long customerId);
    CartDto addItem(Long customerId, Long productId, Long vendorId, String name, String sku, String imageUrl, int quantity, java.math.BigDecimal unitPrice);
    CartDto updateQuantity(Long customerId, Long cartItemId, int quantity);
    CartDto removeItem(Long customerId, Long cartItemId);
    void clearCart(Long customerId);
}
