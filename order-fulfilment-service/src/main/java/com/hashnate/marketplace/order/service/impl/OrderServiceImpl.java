package com.hashnate.marketplace.order.service.impl;

import com.hashnate.marketplace.common.dto.OrderDto;
import com.hashnate.marketplace.common.dto.OrderItemDto;
import com.hashnate.marketplace.common.dto.VendorSubOrderDto;
import com.hashnate.marketplace.common.enums.OrderStatus;
import com.hashnate.marketplace.common.exception.MarketplaceException;
import com.hashnate.marketplace.common.exception.ResourceNotFoundException;
import com.hashnate.marketplace.order.entity.Order;
import com.hashnate.marketplace.order.entity.OrderItem;
import com.hashnate.marketplace.order.entity.VendorSubOrder;
import com.hashnate.marketplace.order.repository.OrderRepository;
import com.hashnate.marketplace.order.repository.VendorSubOrderRepository;
import com.hashnate.marketplace.order.service.OrderService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OrderServiceImpl implements OrderService {

    private final OrderRepository orderRepository;
    private final VendorSubOrderRepository vendorSubOrderRepository;

    @Override
    @Transactional
    public OrderDto createOrderFromCart(Long customerId, String customerEmail, String customerName,
                                         String shippingAddress, String billingAddress,
                                         List<CreateOrderItemRequest> items) {
        if (items == null || items.isEmpty()) {
            throw new MarketplaceException("Cannot create an order with an empty cart", "EMPTY_ORDER");
        }

        String parentOrderNumber = "ORD-" + System.currentTimeMillis();

        Order order = Order.builder()
                .orderNumber(parentOrderNumber)
                .customerId(customerId)
                .customerEmail(customerEmail)
                .customerName(customerName)
                .shippingAddress(shippingAddress)
                .billingAddress(billingAddress)
                .overallStatus(OrderStatus.PENDING_PAYMENT)
                .totalItemsAmount(BigDecimal.ZERO)
                .totalShippingAmount(BigDecimal.ZERO)
                .totalTaxAmount(BigDecimal.ZERO)
                .totalDiscountAmount(BigDecimal.ZERO)
                .grandTotal(BigDecimal.ZERO)
                .build();

        // Multi-Vendor Split Logic: Group items by Vendor ID
        Map<Long, List<CreateOrderItemRequest>> vendorGroups = items.stream()
                .collect(Collectors.groupingBy(CreateOrderItemRequest::vendorId));

        BigDecimal totalItemsSum = BigDecimal.ZERO;
        BigDecimal totalShippingSum = BigDecimal.ZERO;
        BigDecimal totalTaxSum = BigDecimal.ZERO;

        int subOrderIndex = 1;
        for (Map.Entry<Long, List<CreateOrderItemRequest>> entry : vendorGroups.entrySet()) {
            Long vendorId = entry.getKey();
            List<CreateOrderItemRequest> vendorItems = entry.getValue();

            String subOrderNumber = parentOrderNumber + "-V" + subOrderIndex++;
            BigDecimal subTotal = BigDecimal.ZERO;
            BigDecimal subCommissionTotal = BigDecimal.ZERO;
            BigDecimal subVendorEarningsTotal = BigDecimal.ZERO;

            VendorSubOrder subOrder = VendorSubOrder.builder()
                    .subOrderNumber(subOrderNumber)
                    .order(order)
                    .vendorId(vendorId)
                    .status(OrderStatus.PENDING_PAYMENT)
                    .shippingAmount(new BigDecimal("5.00")) // Sample shipping per vendor
                    .taxAmount(BigDecimal.ZERO)
                    .discountAmount(BigDecimal.ZERO)
                    .subTotal(BigDecimal.ZERO)
                    .totalAmount(BigDecimal.ZERO)
                    .platformCommissionTotal(BigDecimal.ZERO)
                    .vendorNetEarnings(BigDecimal.ZERO)
                    .build();

            for (CreateOrderItemRequest itemReq : vendorItems) {
                BigDecimal lineTotal = itemReq.unitPrice().multiply(BigDecimal.valueOf(itemReq.quantity()));
                BigDecimal commRate = itemReq.commissionRate() != null ? itemReq.commissionRate() : new BigDecimal("10.00");
                BigDecimal commAmount = lineTotal.multiply(commRate).divide(new BigDecimal("100.00"), 2, RoundingMode.HALF_UP);
                BigDecimal netEarnings = lineTotal.subtract(commAmount);

                OrderItem orderItem = OrderItem.builder()
                        .subOrder(subOrder)
                        .productId(itemReq.productId())
                        .productName(itemReq.productName())
                        .productSku(itemReq.productSku())
                        .quantity(itemReq.quantity())
                        .unitPrice(itemReq.unitPrice())
                        .platformCommissionRate(commRate)
                        .platformCommissionAmount(commAmount)
                        .vendorNetEarnings(netEarnings)
                        .lineTotal(lineTotal)
                        .build();

                subOrder.addItem(orderItem);

                subTotal = subTotal.add(lineTotal);
                subCommissionTotal = subCommissionTotal.add(commAmount);
                subVendorEarningsTotal = subVendorEarningsTotal.add(netEarnings);
            }

            BigDecimal subTax = subTotal.multiply(new BigDecimal("0.05")).setScale(2, RoundingMode.HALF_UP);
            subOrder.setSubTotal(subTotal);
            subOrder.setTaxAmount(subTax);
            subOrder.setPlatformCommissionTotal(subCommissionTotal);
            subOrder.setVendorNetEarnings(subVendorEarningsTotal);
            subOrder.setTotalAmount(subTotal.add(subOrder.getShippingAmount()).add(subTax));

            totalItemsSum = totalItemsSum.add(subTotal);
            totalShippingSum = totalShippingSum.add(subOrder.getShippingAmount());
            totalTaxSum = totalTaxSum.add(subTax);

            order.addSubOrder(subOrder);
        }

        order.setTotalItemsAmount(totalItemsSum);
        order.setTotalShippingAmount(totalShippingSum);
        order.setTotalTaxAmount(totalTaxSum);
        order.setGrandTotal(totalItemsSum.add(totalShippingSum).add(totalTaxSum));

        Order saved = orderRepository.save(order);
        return mapToDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderDto getOrderById(Long orderId) {
        Order order = orderRepository.findWithDetailsById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Order", orderId));
        return mapToDto(order);
    }

    @Override
    @Transactional(readOnly = true)
    public OrderDto getOrderByOrderNumber(String orderNumber) {
        Order order = orderRepository.findByOrderNumber(orderNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Order Number", orderNumber));
        return mapToDto(order);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<OrderDto> getCustomerOrders(Long customerId, Pageable pageable) {
        return orderRepository.findByCustomerIdOrderByCreatedAtDesc(customerId, pageable).map(this::mapToDto);
    }

    @Override
    @Transactional(readOnly = true)
    public List<OrderDto> getAllOrders() {
        return orderRepository.findAll(org.springframework.data.domain.Sort.by(org.springframework.data.domain.Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public VendorSubOrderDto getSubOrderById(Long subOrderId) {
        VendorSubOrder subOrder = vendorSubOrderRepository.findWithItemsById(subOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Vendor Sub-Order", subOrderId));
        return mapSubOrderToDto(subOrder);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<VendorSubOrderDto> getVendorSubOrders(Long vendorId, OrderStatus status, Pageable pageable) {
        if (status != null) {
            return vendorSubOrderRepository.findByVendorIdAndStatusOrderByCreatedAtDesc(vendorId, status, pageable)
                    .map(this::mapSubOrderToDto);
        }
        return vendorSubOrderRepository.findByVendorIdOrderByCreatedAtDesc(vendorId, pageable)
                .map(this::mapSubOrderToDto);
    }

    @Override
    @Transactional
    public VendorSubOrderDto updateSubOrderStatus(Long subOrderId, OrderStatus status, String carrier, String trackingNumber) {
        return updateSubOrderStatus(subOrderId, status, null, carrier, trackingNumber);
    }

    @Override
    @Transactional
    public VendorSubOrderDto updateSubOrderStatus(Long subOrderId, OrderStatus status, Long vendorId, String carrier, String trackingNumber) {
        VendorSubOrder subOrder = vendorSubOrderRepository.findWithItemsById(subOrderId)
                .orElseThrow(() -> new ResourceNotFoundException("Vendor Sub-Order", subOrderId));

        subOrder.setStatus(status);
        if (vendorId != null) {
            subOrder.setVendorId(vendorId);
        }
        if (carrier != null && !carrier.isEmpty()) {
            subOrder.setCarrierName(carrier);
        }
        if (trackingNumber != null && !trackingNumber.isEmpty()) {
            subOrder.setTrackingNumber(trackingNumber);
        }

        if (status == OrderStatus.SHIPPED) {
            subOrder.setDispatchedAt(Instant.now());
        } else if (status == OrderStatus.DELIVERED) {
            subOrder.setDeliveredAt(Instant.now());
        }

        VendorSubOrder saved = vendorSubOrderRepository.save(subOrder);
        return mapSubOrderToDto(saved);
    }

    private OrderDto mapToDto(Order o) {
        List<VendorSubOrderDto> subOrderDtos = o.getVendorSubOrders() != null
                ? o.getVendorSubOrders().stream().map(this::mapSubOrderToDto).collect(Collectors.toList())
                : Collections.emptyList();

        return OrderDto.builder()
                .id(o.getId())
                .orderNumber(o.getOrderNumber())
                .customerId(o.getCustomerId())
                .customerEmail(o.getCustomerEmail())
                .customerName(o.getCustomerName())
                .overallStatus(o.getOverallStatus())
                .vendorSubOrders(subOrderDtos)
                .totalItemsAmount(o.getTotalItemsAmount())
                .totalShippingAmount(o.getTotalShippingAmount())
                .totalTaxAmount(o.getTotalTaxAmount())
                .totalDiscountAmount(o.getTotalDiscountAmount())
                .grandTotal(o.getGrandTotal())
                .shippingAddress(o.getShippingAddress())
                .billingAddress(o.getBillingAddress())
                .createdAt(o.getCreatedAt())
                .completedAt(o.getCompletedAt())
                .build();
    }

    private VendorSubOrderDto mapSubOrderToDto(VendorSubOrder s) {
        List<OrderItemDto> itemDtos = s.getItems() != null
                ? s.getItems().stream().map(i -> OrderItemDto.builder()
                .id(i.getId())
                .productId(i.getProductId())
                .productName(i.getProductName())
                .productSku(i.getProductSku())
                .vendorId(s.getVendorId())
                .quantity(i.getQuantity())
                .unitPrice(i.getUnitPrice())
                .taxAmount(i.getTaxAmount())
                .discountAmount(i.getDiscountAmount())
                .platformCommissionRate(i.getPlatformCommissionRate())
                .platformCommissionAmount(i.getPlatformCommissionAmount())
                .vendorNetEarnings(i.getVendorNetEarnings())
                .lineTotal(i.getLineTotal())
                .build()).collect(Collectors.toList())
                : Collections.emptyList();

        return VendorSubOrderDto.builder()
                .id(s.getId())
                .subOrderNumber(s.getSubOrderNumber())
                .parentOrderId(s.getOrder() != null ? s.getOrder().getId() : null)
                .vendorId(s.getVendorId())
                .status(s.getStatus())
                .items(itemDtos)
                .subTotal(s.getSubTotal())
                .shippingAmount(s.getShippingAmount())
                .taxAmount(s.getTaxAmount())
                .discountAmount(s.getDiscountAmount())
                .totalAmount(s.getTotalAmount())
                .platformCommissionTotal(s.getPlatformCommissionTotal())
                .vendorNetEarnings(s.getVendorNetEarnings())
                .carrierName(s.getCarrierName())
                .trackingNumber(s.getTrackingNumber())
                .estimatedDelivery(s.getEstimatedDelivery())
                .dispatchedAt(s.getDispatchedAt())
                .deliveredAt(s.getDeliveredAt())
                .build();
    }
}
