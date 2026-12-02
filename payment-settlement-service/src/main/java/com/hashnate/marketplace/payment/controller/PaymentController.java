package com.hashnate.marketplace.payment.controller;

import com.hashnate.marketplace.common.dto.ApiResponse;
import com.hashnate.marketplace.common.dto.PaymentRequestDto;
import com.hashnate.marketplace.common.dto.PaymentResponseDto;
import com.hashnate.marketplace.payment.service.PaymentSettlementService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentSettlementService paymentService;

    @PostMapping("/charge")
    public ResponseEntity<ApiResponse<PaymentResponseDto>> charge(@RequestBody PaymentRequestDto request) {
        PaymentResponseDto response = paymentService.processPayment(request);
        return ResponseEntity.ok(ApiResponse.ok(response, "Payment authorized and captured"));
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<ApiResponse<PaymentResponseDto>> getPayment(@PathVariable("orderId") Long orderId) {
        return ResponseEntity.ok(ApiResponse.ok(paymentService.getPaymentByOrderId(orderId)));
    }

    @GetMapping("/all")
    public ResponseEntity<ApiResponse<java.util.List<PaymentResponseDto>>> getAllPayments() {
        return ResponseEntity.ok(ApiResponse.ok(paymentService.getAllPayments()));
    }
}
