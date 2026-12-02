package com.hashnate.marketplace.order.shipping;

import java.util.List;

public interface ShippingService {
    ShippingDto.ShippingRulesDto getShippingRules();
    ShippingDto.ShippingRulesDto updateShippingRules(ShippingDto.ShippingRulesDto dto);

    ShippingDto.BookPickupResponse bookCourierPickup(ShippingDto.BookPickupRequest request);
    List<ShippingDto.ConsignmentDto> getLiveConsignments();
    boolean processCarrierWebhook(ShippingDto.ShippingWebhookRequest request);
}
