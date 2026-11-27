package com.hashnate.marketplace.inventory.service;

import com.hashnate.marketplace.inventory.entity.InventoryItem;

import java.util.List;

public interface InventoryService {
    InventoryItem setStock(Long productId, Long vendorId, int quantity, int lowStockThreshold);
    boolean reserveStock(Long productId, int quantity);
    void releaseReservedStock(Long productId, int quantity);
    void commitDeduction(Long productId, int quantity);
    InventoryItem getStockByProductId(Long productId);
    List<InventoryItem> getVendorInventory(Long vendorId);
    List<InventoryItem> getLowStockAlerts();
}
