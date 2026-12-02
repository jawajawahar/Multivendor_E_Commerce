package com.hashnate.marketplace.order.shipping;

import com.hashnate.marketplace.common.enums.OrderStatus;
import com.hashnate.marketplace.common.exception.ResourceNotFoundException;
import com.hashnate.marketplace.order.entity.Order;
import com.hashnate.marketplace.order.entity.VendorSubOrder;
import com.hashnate.marketplace.order.repository.VendorSubOrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ShippingServiceImpl implements ShippingService {

    private final VendorSubOrderRepository subOrderRepository;

    private BigDecimal freeShippingThreshold = new BigDecimal("1999.00");
    private final Map<String, ShippingDto.CarrierDto> carrierMap = new ConcurrentHashMap<>();
    private final Map<String, ShippingDto.DeliveryZoneDto> zoneMap = new ConcurrentHashMap<>();

    {
        initSriLankaLogisticsDefaults();
    }

    private void initSriLankaLogisticsDefaults() {
        // Sri Lanka Courier Partners
        addCarrier(ShippingDto.CarrierDto.builder()
                .id("C1").name("Koombiyo Delivery LK").code("KOOMBIYO").serviceType("Island-wide COD & Express Cargo")
                .status("ACTIVE").avgDeliveryDays("1-2 days").slaRate(98.6).apiConnected(true)
                .apiKey("kb_live_sec_99348123").webhookSecret("whsec_kb_882341").isDefault(true).build());

        addCarrier(ShippingDto.CarrierDto.builder()
                .id("C2").name("Domex Express Logistics").code("DOMEX").serviceType("25-District Surface & Air Freight")
                .status("ACTIVE").avgDeliveryDays("2-3 days").slaRate(97.2).apiConnected(true)
                .apiKey("dmx_live_sec_11029481").webhookSecret("whsec_dmx_441290").isDefault(false).build());

        addCarrier(ShippingDto.CarrierDto.builder()
                .id("C3").name("PromptX Express Courier").code("PROMPTX").serviceType("Doorstep Priority Express")
                .status("ACTIVE").avgDeliveryDays("2-4 days").slaRate(95.4).apiConnected(true)
                .apiKey("px_live_sec_77219482").webhookSecret("whsec_px_331902").isDefault(false).build());

        addCarrier(ShippingDto.CarrierDto.builder()
                .id("C4").name("Pronto Lanka Logistics").code("PRONTO").serviceType("Commercial Freight & Secured Delivery")
                .status("ACTIVE").avgDeliveryDays("2-4 days").slaRate(94.5).apiConnected(true)
                .apiKey("pronto_sec_33019284").webhookSecret("whsec_pronto_110928").isDefault(false).build());

        addCarrier(ShippingDto.CarrierDto.builder()
                .id("C5").name("PickMe Flash Hyperlocal").code("PICKME").serviceType("Same-Day Instant Dispatch (Western Province)")
                .status("ACTIVE").avgDeliveryDays("2-4 hours").slaRate(99.1).apiConnected(true)
                .apiKey("pm_live_sec_55019284").webhookSecret("whsec_pm_990182").isDefault(false).build());

        // Sri Lanka Delivery Zones
        addZone(ShippingDto.DeliveryZoneDto.builder()
                .id("LK-Z1").zoneName("Zone A · Greater Colombo & Western Province")
                .coverage("Colombo, Gampaha, Kalutara, Negombo, Dehiwala-Mount Lavinia")
                .baseWeightKg(1.0).ratePerBase(new BigDecimal("350.00")).ratePerAddlKg(new BigDecimal("80.00"))
                .estimatedDays("24-48 hours").build());

        addZone(ShippingDto.DeliveryZoneDto.builder()
                .id("LK-Z2").zoneName("Zone B · Central & Southern Province")
                .coverage("Kandy, Galle, Matara, Kurunegala, Ratnapura, Kegalle")
                .baseWeightKg(1.0).ratePerBase(new BigDecimal("450.00")).ratePerAddlKg(new BigDecimal("100.00"))
                .estimatedDays("2-3 business days").build());

        addZone(ShippingDto.DeliveryZoneDto.builder()
                .id("LK-Z3").zoneName("Zone C · Eastern & Northern Province")
                .coverage("Jaffna, Batticaloa, Trincomalee, Ampara, Kilinochchi, Vavuniya, Mannar")
                .baseWeightKg(1.0).ratePerBase(new BigDecimal("550.00")).ratePerAddlKg(new BigDecimal("120.00"))
                .estimatedDays("3-4 business days").build());

        addZone(ShippingDto.DeliveryZoneDto.builder()
                .id("LK-Z4").zoneName("Zone D · North Central, Uva & Hill Country")
                .coverage("Anuradhapura, Polonnaruwa, Badulla, Monaragala, Nuwara Eliya, Bandarawela")
                .baseWeightKg(1.0).ratePerBase(new BigDecimal("500.00")).ratePerAddlKg(new BigDecimal("100.00"))
                .estimatedDays("3-5 business days").build());
    }

    private void addCarrier(ShippingDto.CarrierDto c) {
        carrierMap.put(c.getCode(), c);
    }

    private void addZone(ShippingDto.DeliveryZoneDto z) {
        zoneMap.put(z.getId(), z);
    }

    @Override
    public ShippingDto.ShippingRulesDto getShippingRules() {
        return ShippingDto.ShippingRulesDto.builder()
                .freeShippingThreshold(freeShippingThreshold)
                .carriers(new ArrayList<>(carrierMap.values()))
                .zones(new ArrayList<>(zoneMap.values()))
                .build();
    }

    @Override
    public ShippingDto.ShippingRulesDto updateShippingRules(ShippingDto.ShippingRulesDto dto) {
        if (dto.getFreeShippingThreshold() != null) {
            this.freeShippingThreshold = dto.getFreeShippingThreshold();
        }
        if (dto.getCarriers() != null) {
            for (ShippingDto.CarrierDto c : dto.getCarriers()) {
                if (c.getCode() != null) {
                    carrierMap.put(c.getCode(), c);
                }
            }
        }
        if (dto.getZones() != null) {
            for (ShippingDto.DeliveryZoneDto z : dto.getZones()) {
                if (z.getId() != null) {
                    zoneMap.put(z.getId(), z);
                }
            }
        }
        return getShippingRules();
    }

    @Override
    @Transactional
    public ShippingDto.BookPickupResponse bookCourierPickup(ShippingDto.BookPickupRequest request) {
        VendorSubOrder subOrder = subOrderRepository.findWithItemsById(request.getSubOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Vendor Sub-Order", request.getSubOrderId()));

        String carrierCode = request.getCarrierCode() != null && !request.getCarrierCode().isBlank()
                ? request.getCarrierCode().toUpperCase()
                : "KOOMBIYO";

        ShippingDto.CarrierDto carrier = carrierMap.getOrDefault(carrierCode,
                carrierMap.values().stream().filter(ShippingDto.CarrierDto::isDefault).findFirst().orElse(null));

        String carrierName = carrier != null ? carrier.getName() : "Koombiyo Delivery LK";

        // Generate authentic Sri Lankan Courier AWB tracking number
        long randomSuffix = 100000 + (long) (Math.random() * 899999);
        String prefix = "KB-LK-";
        if ("DOMEX".equals(carrierCode)) prefix = "DMX-LK-";
        else if ("PROMPTX".equals(carrierCode)) prefix = "PX-LK-";
        else if ("PRONTO".equals(carrierCode)) prefix = "PRN-LK-";
        else if ("PICKME".equals(carrierCode)) prefix = "PM-LK-";

        String trackingNo = prefix + randomSuffix;

        subOrder.setCarrierName(carrierName);
        subOrder.setTrackingNumber(trackingNo);
        subOrder.setStatus(OrderStatus.SHIPPED);
        subOrder.setDispatchedAt(Instant.now());
        subOrder.setEstimatedDelivery(Instant.now().plus(Duration.ofDays(2)));

        subOrderRepository.save(subOrder);

        return ShippingDto.BookPickupResponse.builder()
                .subOrderId(subOrder.getId())
                .subOrderNumber(subOrder.getSubOrderNumber())
                .carrierName(carrierName)
                .carrierCode(carrierCode)
                .trackingNumber(trackingNo)
                .status("SHIPPED")
                .labelUrl("/api/v1/shipping/label/" + trackingNo)
                .dispatchedAt(subOrder.getDispatchedAt())
                .estimatedDelivery(subOrder.getEstimatedDelivery())
                .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ShippingDto.ConsignmentDto> getLiveConsignments() {
        List<VendorSubOrder> all = subOrderRepository.findAll();
        List<ShippingDto.ConsignmentDto> list = new ArrayList<>();

        for (VendorSubOrder s : all) {
            if (s.getStatus() == OrderStatus.SHIPPED || s.getStatus() == OrderStatus.DELIVERED || s.getStatus() == OrderStatus.COMPLETED) {
                Order parent = s.getOrder();
                String milestone;
                if (s.getStatus() == OrderStatus.DELIVERED || s.getStatus() == OrderStatus.COMPLETED) {
                    milestone = "Delivered to Customer";
                } else if (s.getDispatchedAt() != null && Instant.now().isAfter(s.getDispatchedAt().plus(Duration.ofDays(1)))) {
                    milestone = "Out for Doorstep Delivery";
                } else {
                    milestone = "In Transit - Hub Dispatch";
                }

                list.add(ShippingDto.ConsignmentDto.builder()
                        .id(s.getId())
                        .orderId(parent != null ? parent.getId() : null)
                        .subOrderNumber(s.getSubOrderNumber())
                        .orderNumber(parent != null ? parent.getOrderNumber() : s.getSubOrderNumber())
                        .carrierName(s.getCarrierName() != null ? s.getCarrierName() : "Koombiyo Delivery LK")
                        .trackingNumber(s.getTrackingNumber() != null ? s.getTrackingNumber() : "AWB-LK-" + s.getId())
                        .customerName(parent != null ? parent.getCustomerName() : "Registered Buyer")
                        .shippingAddress(parent != null ? parent.getShippingAddress() : "Sri Lanka")
                        .status(s.getStatus().name())
                        .totalAmount(s.getTotalAmount())
                        .dispatchedAt(s.getDispatchedAt() != null ? s.getDispatchedAt() : s.getCreatedAt())
                        .deliveredAt(s.getDeliveredAt())
                        .estimatedDelivery(s.getEstimatedDelivery() != null ? s.getEstimatedDelivery() : Instant.now().plus(Duration.ofDays(2)))
                        .milestone(milestone)
                        .build());
            }
        }

        list.sort((a, b) -> {
            Instant t1 = a.getDispatchedAt() != null ? a.getDispatchedAt() : Instant.EPOCH;
            Instant t2 = b.getDispatchedAt() != null ? b.getDispatchedAt() : Instant.EPOCH;
            return t2.compareTo(t1);
        });

        return list;
    }

    @Override
    @Transactional
    public boolean processCarrierWebhook(ShippingDto.ShippingWebhookRequest request) {
        if (request.getTrackingNumber() == null || request.getTrackingNumber().isBlank()) {
            return false;
        }

        List<VendorSubOrder> all = subOrderRepository.findAll();
        for (VendorSubOrder s : all) {
            if (request.getTrackingNumber().equalsIgnoreCase(s.getTrackingNumber())) {
                if ("DELIVERED".equalsIgnoreCase(request.getMilestone())) {
                    s.setStatus(OrderStatus.DELIVERED);
                    s.setDeliveredAt(Instant.now());
                    subOrderRepository.save(s);
                    return true;
                }
            }
        }
        return false;
    }
}
