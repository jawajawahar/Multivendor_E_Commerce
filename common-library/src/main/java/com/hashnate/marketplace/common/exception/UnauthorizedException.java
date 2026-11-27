package com.hashnate.marketplace.common.exception;

public class UnauthorizedException extends MarketplaceException {
    public UnauthorizedException(String message) {
        super(message, "ACCESS_DENIED");
    }
}
