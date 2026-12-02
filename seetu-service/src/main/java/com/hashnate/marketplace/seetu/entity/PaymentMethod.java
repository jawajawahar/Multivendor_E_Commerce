package com.hashnate.marketplace.seetu.entity;

/**
 * ONLINE is paid in-app; CASH is collected in person by admin;
 * BANK_TRANSFER is a member bank deposit/transfer verified by admin via uploaded slip.
 */
public enum PaymentMethod {
    ONLINE,
    CASH,
    BANK_TRANSFER
}
