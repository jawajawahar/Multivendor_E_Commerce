package com.hashnate.marketplace.order.controller;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.common.dto.OrderDto;
import com.hashnate.marketplace.common.dto.VendorSubOrderDto;
import com.hashnate.marketplace.common.enums.OrderStatus;
import com.hashnate.marketplace.order.repository.OrderRepository;
import com.hashnate.marketplace.order.repository.VendorSubOrderRepository;
import com.hashnate.marketplace.order.service.OrderService;
import lombok.Data;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;
    private final VendorSubOrderRepository subOrderRepo;
    private final OrderRepository orderRepo;

    @Data
    public static class CheckoutRequest {
        private Long customerId;
        private String customerEmail;
        private String customerName;
        private String shippingAddress;
        private String billingAddress;
        private List<OrderService.CreateOrderItemRequest> items;
    }

    @PostMapping("/checkout")
    public ResponseEntity<ApiResponse<OrderDto>> checkout(@RequestBody CheckoutRequest request) {
        OrderDto created = orderService.createOrderFromCart(
                request.getCustomerId(),
                request.getCustomerEmail(),
                request.getCustomerName(),
                request.getShippingAddress(),
                request.getBillingAddress(),
                request.getItems()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(created, "Order placed successfully"));
    }

    @GetMapping("/all")
    public ResponseEntity<ApiResponse<List<OrderDto>>> getAllOrders() {
        return ResponseEntity.ok(ApiResponse.ok(orderService.getAllOrders()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderDto>> getOrderById(@PathVariable("id") Long id) {
        OrderDto order = orderService.getOrderById(id);
        return ResponseEntity.ok(ApiResponse.ok(order));
    }

    @GetMapping("/number/{orderNumber}")
    public ResponseEntity<ApiResponse<OrderDto>> getOrderByNumber(@PathVariable("orderNumber") String orderNumber) {
        OrderDto order = orderService.getOrderByOrderNumber(orderNumber);
        return ResponseEntity.ok(ApiResponse.ok(order));
    }

    @GetMapping("/customer/{customerId}")
    public ResponseEntity<ApiResponse<Page<OrderDto>>> getCustomerOrders(
            @PathVariable("customerId") Long customerId,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "20") int size) {
        Page<OrderDto> orders = orderService.getCustomerOrders(customerId, PageRequest.of(page, size));
        return ResponseEntity.ok(ApiResponse.ok(orders));
    }

    // Vendor Fulfilment endpoints
    @GetMapping("/sub-orders/{subOrderId}")
    public ResponseEntity<ApiResponse<VendorSubOrderDto>> getSubOrder(@PathVariable("subOrderId") Long subOrderId) {
        VendorSubOrderDto subOrder = orderService.getSubOrderById(subOrderId);
        return ResponseEntity.ok(ApiResponse.ok(subOrder));
    }

    @GetMapping("/vendor/{vendorId}")
    public ResponseEntity<ApiResponse<Page<VendorSubOrderDto>>> getVendorOrders(
            @PathVariable("vendorId") Long vendorId,
            @RequestParam(name = "status", required = false) OrderStatus status,
            @RequestParam(name = "page", defaultValue = "0") int page,
            @RequestParam(name = "size", defaultValue = "20") int size) {
        Page<VendorSubOrderDto> subOrders = orderService.getVendorSubOrders(vendorId, status, PageRequest.of(page, size));
        return ResponseEntity.ok(ApiResponse.ok(subOrders));
    }

    @PatchMapping("/sub-orders/{subOrderId}/status")
    public ResponseEntity<ApiResponse<VendorSubOrderDto>> updateSubOrderStatus(
            @PathVariable("subOrderId") Long subOrderId,
            @RequestParam("status") OrderStatus status,
            @RequestParam(name = "vendorId", required = false) Long vendorId,
            @RequestParam(name = "carrier", required = false) String carrier,
            @RequestParam(name = "trackingNumber", required = false) String trackingNumber) {
        VendorSubOrderDto updated = orderService.updateSubOrderStatus(subOrderId, status, vendorId, carrier, trackingNumber);
        return ResponseEntity.ok(ApiResponse.ok(updated, "Vendor fulfilment status updated"));
    }

    @GetMapping("/verify-purchase")
    public ResponseEntity<ApiResponse<Boolean>> verifyPurchase(
            @RequestParam("customerId") Long customerId,
            @RequestParam("productId") Long productId) {
        boolean eligible = subOrderRepo.existsDeliveredPurchaseByCustomerAndProduct(customerId, productId);
        return ResponseEntity.ok(ApiResponse.ok(eligible));
    }

    public record CustomerMetrics(
            Long customerId,
            long totalOrders,
            java.math.BigDecimal totalSpent,
            java.time.Instant lastOrderAt,
            String lastAddress
    ) {}

    @GetMapping("/metrics/customers")
    public ResponseEntity<ApiResponse<java.util.List<CustomerMetrics>>> getCustomerMetrics() {
        java.util.List<Object[]> rows = orderRepo.findCustomerOrderAggregates();
        java.util.List<CustomerMetrics> list = rows.stream().map(r -> new CustomerMetrics(
                ((Number) r[0]).longValue(),
                ((Number) r[1]).longValue(),
                (java.math.BigDecimal) r[2],
                (java.time.Instant) r[3],
                (String) r[4]
        )).toList();
        return ResponseEntity.ok(ApiResponse.ok(list));
    }
}
