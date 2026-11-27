package com.hashnate.marketplace.seetu.entity;

/**
 * ENROLLING until every slot is taken, ACTIVE while monthly draws run, COMPLETED after the last draw.
 */
public enum SeetuGroupStatus {
    ENROLLING,
    ACTIVE,
    COMPLETED,
    CANCELLED
}
