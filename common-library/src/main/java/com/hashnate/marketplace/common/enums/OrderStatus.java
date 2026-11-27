package com.hashnate.marketplace.common.enums;

/**
 * Order Lifecycle states defined in Section 9.3 of Hashnate Specification:
 * PENDING_PAYMENT -> CONFIRMED -> PROCESSING -> READY_PACKED -> SHIPPED -> DELIVERED -> COMPLETED
 * Terminal/Special states: CANCELLED, RETURN_REFUNDED
 */
public enum OrderStatus {
    PENDING_PAYMENT,
    CONFIRMED,
    PROCESSING,
    READY_PACKED,
    SHIPPED,
    DELIVERED,
    COMPLETED,
    CANCELLED,
    RETURN_REFUNDED
}
