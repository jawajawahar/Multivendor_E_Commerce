package com.hashnate.marketplace.common.exception;

public class MarketplaceException extends RuntimeException {
    private final String errorCode;

    public MarketplaceException(String message) {
        super(message);
        this.errorCode = "MARKETPLACE_ERROR";
    }

    public MarketplaceException(String message, String errorCode) {
        super(message);
        this.errorCode = errorCode;
    }

    public String getErrorCode() {
        return errorCode;
    }
}
