package com.hashnate.marketplace.common.enums;

/**
 * Dispute stages as per Section 11.2 of the Hashnate Proposal:
 * Opened -> Vendor Response -> Negotiation -> Escalation -> Admin Decision -> Closure
 */
public enum DisputeStatus {
    OPENED,
    VENDOR_RESPONDED,
    UNDER_NEGOTIATION,
    ESCALATED_TO_ADMIN,
    RESOLVED_BUYER_FAVORED,
    RESOLVED_SELLER_FAVORED,
    REJECTED,
    CLOSED
}
