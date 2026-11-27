package com.hashnate.marketplace.common.exception;

public class InsufficientStockException extends MarketplaceException {
    public InsufficientStockException(Long productId, int requested, int available) {
        super(String.format("Insufficient stock for product ID %d. Requested: %d, Available: %d",
                productId, requested, available), "INSUFFICIENT_STOCK");
    }
}
