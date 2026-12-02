package com.hashnate.marketplace.order.service;

import com.hashnate.marketplace.common.dto.OrderDto;
import com.hashnate.marketplace.common.dto.VendorSubOrderDto;
import com.hashnate.marketplace.common.enums.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface OrderService {
    OrderDto createOrderFromCart(Long customerId, String customerEmail, String customerName,
                                 String shippingAddress, String billingAddress,
                                 List<CreateOrderItemRequest> items);

    OrderDto getOrderById(Long orderId);
    OrderDto getOrderByOrderNumber(String orderNumber);
    Page<OrderDto> getCustomerOrders(Long customerId, Pageable pageable);
    List<OrderDto> getAllOrders();

    // Vendor Fulfilment capabilities
    VendorSubOrderDto getSubOrderById(Long subOrderId);
    Page<VendorSubOrderDto> getVendorSubOrders(Long vendorId, OrderStatus status, Pageable pageable);
    VendorSubOrderDto updateSubOrderStatus(Long subOrderId, OrderStatus status, String carrier, String trackingNumber);
    VendorSubOrderDto updateSubOrderStatus(Long subOrderId, OrderStatus status, Long vendorId, String carrier, String trackingNumber);

    record CreateOrderItemRequest(
            Long productId,
            String productName,
            String productSku,
            Long vendorId,
            int quantity,
            java.math.BigDecimal unitPrice,
            java.math.BigDecimal commissionRate
    ) {}
}
