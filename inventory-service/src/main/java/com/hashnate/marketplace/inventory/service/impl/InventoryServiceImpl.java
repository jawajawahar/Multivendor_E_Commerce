package com.hashnate.marketplace.inventory.service.impl;

import com.hashnate.marketplace.common.exception.InsufficientStockException;
import com.hashnate.marketplace.common.exception.ResourceNotFoundException;
import com.hashnate.marketplace.inventory.entity.InventoryItem;
import com.hashnate.marketplace.inventory.repository.InventoryRepository;
import com.hashnate.marketplace.inventory.service.InventoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class InventoryServiceImpl implements InventoryService {

    private final InventoryRepository inventoryRepository;

    @Override
    @Transactional
    public InventoryItem setStock(Long productId, Long vendorId, int quantity, int lowStockThreshold) {
        InventoryItem item = inventoryRepository.findByProductId(productId)
                .orElse(InventoryItem.builder()
                        .productId(productId)
                        .vendorId(vendorId)
                        .build());

        item.setAvailableQuantity(quantity);
        item.setLowStockThreshold(lowStockThreshold);
        return inventoryRepository.save(item);
    }

    @Override
    @Transactional
    public boolean reserveStock(Long productId, int quantity) {
        InventoryItem item = inventoryRepository.findByProductIdForUpdate(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory for product", productId));

        if (item.getAvailableQuantity() < quantity) {
            throw new InsufficientStockException(productId, quantity, item.getAvailableQuantity());
        }

        item.setAvailableQuantity(item.getAvailableQuantity() - quantity);
        item.setReservedQuantity(item.getReservedQuantity() + quantity);
        inventoryRepository.save(item);
        return true;
    }

    @Override
    @Transactional
    public void releaseReservedStock(Long productId, int quantity) {
        InventoryItem item = inventoryRepository.findByProductIdForUpdate(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory for product", productId));

        int toRelease = Math.min(item.getReservedQuantity(), quantity);
        item.setReservedQuantity(item.getReservedQuantity() - toRelease);
        item.setAvailableQuantity(item.getAvailableQuantity() + toRelease);
        inventoryRepository.save(item);
    }

    @Override
    @Transactional
    public void commitDeduction(Long productId, int quantity) {
        InventoryItem item = inventoryRepository.findByProductIdForUpdate(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory for product", productId));

        int deduction = Math.min(item.getReservedQuantity(), quantity);
        item.setReservedQuantity(item.getReservedQuantity() - deduction);
        inventoryRepository.save(item);
    }

    @Override
    @Transactional(readOnly = true)
    public InventoryItem getStockByProductId(Long productId) {
        return inventoryRepository.findByProductId(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Inventory for product", productId));
    }

    @Override
    @Transactional(readOnly = true)
    public List<InventoryItem> getVendorInventory(Long vendorId) {
        return inventoryRepository.findByVendorId(vendorId);
    }

    @Override
    @Transactional(readOnly = true)
    public List<InventoryItem> getLowStockAlerts() {
        return inventoryRepository.findLowStockAlerts();
    }
}
