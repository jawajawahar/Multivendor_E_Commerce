package com.hashnate.marketplace.order.shipping;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public class ShippingDto {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class CarrierDto {
        private String id;
        private String name;
        private String code;
        private String serviceType;
        private String status; // ACTIVE, MAINTENANCE, DISABLED
        private String avgDeliveryDays;
        private double slaRate;
        private boolean apiConnected;
        private String apiKey;
        private String webhookSecret;
        private boolean isDefault;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DeliveryZoneDto {
        private String id;
        private String zoneName;
        private String coverage;
        private double baseWeightKg;
        private BigDecimal ratePerBase;
        private BigDecimal ratePerAddlKg;
        private String estimatedDays;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ShippingRulesDto {
        private BigDecimal freeShippingThreshold;
        private List<CarrierDto> carriers;
        private List<DeliveryZoneDto> zones;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BookPickupRequest {
        private Long subOrderId;
        private String carrierCode;
        private String pickupNotes;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class BookPickupResponse {
        private Long subOrderId;
        private String subOrderNumber;
        private String carrierName;
        private String carrierCode;
        private String trackingNumber;
        private String status;
        private String labelUrl;
        private Instant dispatchedAt;
        private Instant estimatedDelivery;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ConsignmentDto {
        private Long id;
        private Long orderId;
        private String subOrderNumber;
        private String orderNumber;
        private String carrierName;
        private String trackingNumber;
        private String customerName;
        private String shippingAddress;
        private String status;
        private BigDecimal totalAmount;
        private Instant dispatchedAt;
        private Instant deliveredAt;
        private Instant estimatedDelivery;
        private String milestone;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ShippingWebhookRequest {
        private String trackingNumber;
        private String milestone; // PICKED_UP, IN_TRANSIT, OUT_FOR_DELIVERY, DELIVERED
        private String carrierCode;
        private String notes;
    }
}
