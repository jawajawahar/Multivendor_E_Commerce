package com.hashnate.marketplace.gateway.controller;

import com.hashnate.marketplace.common.dto.ApiResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import reactor.core.publisher.Mono;

@RestController
@RequestMapping("/fallback")
public class FallbackController {

    @RequestMapping("/service-unavailable")
    public Mono<ResponseEntity<ApiResponse<Void>>> handleServiceUnavailableFallback() {
        ApiResponse<Void> response = ApiResponse.error(
                "Downstream microservice is temporarily unavailable or experiencing high load. Circuit breaker activated.",
                "SERVICE_CIRCUIT_BREAKER_OPEN"
        );
        return Mono.just(ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(response));
    }
}
