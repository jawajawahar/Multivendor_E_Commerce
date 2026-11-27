package com.hashnate.marketplace.gateway.filter;

import com.hashnate.marketplace.common.dsa.TokenBucketRateLimiter;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.concurrent.ConcurrentHashMap;

/**
 * High-performance In-Memory Rate Limiter using Token Bucket DSA.
 * Throttles requests per client IP to safeguard downstream microservices.
 */
@Component
public class TokenBucketRateLimitingFilter implements GlobalFilter, Ordered {

    private final ConcurrentHashMap<String, TokenBucketRateLimiter> limiters = new ConcurrentHashMap<>();

    // 50 requests burst capacity, refilling 10 tokens per second
    private static final long BUCKET_CAPACITY = 50;
    private static final double REFILL_RATE_PER_SECOND = 10.0;

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String clientIp = exchange.getRequest().getRemoteAddress() != null
                ? exchange.getRequest().getRemoteAddress().getAddress().getHostAddress()
                : "UNKNOWN";

        TokenBucketRateLimiter rateLimiter = limiters.computeIfAbsent(
                clientIp,
                ip -> new TokenBucketRateLimiter(BUCKET_CAPACITY, REFILL_RATE_PER_SECOND)
        );

        if (!rateLimiter.tryAcquire()) {
            exchange.getResponse().setStatusCode(HttpStatus.TOO_MANY_REQUESTS);
            exchange.getResponse().getHeaders().add("X-Rate-Limit-Retry-After-Seconds", "1");
            return exchange.getResponse().setComplete();
        }

        return chain.filter(exchange);
    }

    @Override
    public int getOrder() {
        return -200; // Runs before Auth filter
    }
}
