package com.hashnate.marketplace.common.dto;

import com.hashnate.marketplace.common.enums.PaymentStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentRequestDto {
    private Long orderId;
    private String orderNumber;
    private Long customerId;
    private BigDecimal amount;
    private String currency;
    private String paymentMethod;
}
