package com.hashnate.marketplace.cart.service.impl;

import com.hashnate.marketplace.cart.entity.CartItem;
import com.hashnate.marketplace.cart.repository.CartItemRepository;
import com.hashnate.marketplace.cart.service.CartService;
import com.hashnate.marketplace.common.dto.CartDto;
import com.hashnate.marketplace.common.dto.CartItemDto;
import com.hashnate.marketplace.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CartServiceImpl implements CartService {

    private final CartItemRepository cartItemRepository;

    @Override
    @Transactional(readOnly = true)
    public CartDto getCart(Long customerId) {
        List<CartItem> items = cartItemRepository.findByCustomerId(customerId);
        return buildCartDto(customerId, items);
    }

    @Override
    @Transactional
    public CartDto addItem(Long customerId, Long productId, Long vendorId, String name, String sku,
                           String imageUrl, int quantity, BigDecimal unitPrice) {
        Optional<CartItem> existing = cartItemRepository.findByCustomerIdAndProductId(customerId, productId);

        if (existing.isPresent()) {
            CartItem item = existing.get();
            item.setQuantity(item.getQuantity() + quantity);
            cartItemRepository.save(item);
        } else {
            CartItem newItem = CartItem.builder()
                    .customerId(customerId)
                    .productId(productId)
                    .vendorId(vendorId)
                    .productName(name)
                    .productSku(sku)
                    .productImageUrl(imageUrl)
                    .quantity(quantity)
                    .unitPrice(unitPrice)
                    .build();
            cartItemRepository.save(newItem);
        }

        return getCart(customerId);
    }

    @Override
    @Transactional
    public CartDto updateQuantity(Long customerId, Long cartItemId, int quantity) {
        CartItem item = cartItemRepository.findById(cartItemId)
                .orElseThrow(() -> new ResourceNotFoundException("CartItem", cartItemId));

        if (!item.getCustomerId().equals(customerId)) {
            throw new ResourceNotFoundException("CartItem for customer", cartItemId);
        }

        if (quantity <= 0) {
            cartItemRepository.delete(item);
        } else {
            item.setQuantity(quantity);
            cartItemRepository.save(item);
        }

        return getCart(customerId);
    }

    @Override
    @Transactional
    public CartDto removeItem(Long customerId, Long cartItemId) {
        CartItem item = cartItemRepository.findById(cartItemId)
                .orElseThrow(() -> new ResourceNotFoundException("CartItem", cartItemId));

        if (item.getCustomerId().equals(customerId)) {
            cartItemRepository.delete(item);
        }
        return getCart(customerId);
    }

    @Override
    @Transactional
    public void clearCart(Long customerId) {
        cartItemRepository.deleteByCustomerId(customerId);
    }

    private CartDto buildCartDto(Long customerId, List<CartItem> items) {
        List<CartItemDto> itemDtos = items.stream().map(item -> {
            BigDecimal subtotal = item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
            return CartItemDto.builder()
                    .id(item.getId())
                    .productId(item.getProductId())
                    .productName(item.getProductName())
                    .productSku(item.getProductSku())
                    .productImageUrl(item.getProductImageUrl())
                    .vendorId(item.getVendorId())
                    .quantity(item.getQuantity())
                    .unitPrice(item.getUnitPrice())
                    .subTotal(subtotal)
                    .build();
        }).collect(Collectors.toList());

        // Multi-Vendor Grouping: Group items by Vendor ID for split fulfillment
        Map<Long, List<CartItemDto>> vendorGrouped = itemDtos.stream()
                .collect(Collectors.groupingBy(CartItemDto::getVendorId));

        BigDecimal total = itemDtos.stream()
                .map(CartItemDto::getSubTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal estimatedTax = total.multiply(new BigDecimal("0.05")); // 5% sample tax
        BigDecimal estimatedShipping = BigDecimal.valueOf(vendorGrouped.size() * 5.00); // 5.00 per vendor shipment
        BigDecimal grandTotal = total.add(estimatedTax).add(estimatedShipping);

        return CartDto.builder()
                .customerId(customerId)
                .items(itemDtos)
                .vendorGroupedItems(vendorGrouped)
                .totalAmount(total)
                .estimatedTax(estimatedTax)
                .estimatedShipping(estimatedShipping)
                .grandTotal(grandTotal)
                .build();
    }
}
