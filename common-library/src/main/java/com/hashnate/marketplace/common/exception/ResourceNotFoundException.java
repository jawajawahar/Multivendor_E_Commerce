package com.hashnate.marketplace.common.exception;

public class ResourceNotFoundException extends MarketplaceException {
    public ResourceNotFoundException(String resourceName, Object identifier) {
        super(String.format("%s not found with identifier: %s", resourceName, identifier), "RESOURCE_NOT_FOUND");
    }
}
