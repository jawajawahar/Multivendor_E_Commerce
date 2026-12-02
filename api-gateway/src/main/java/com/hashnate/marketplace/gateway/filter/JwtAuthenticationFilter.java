package com.hashnate.marketplace.gateway.filter;

import com.hashnate.marketplace.common.security.JwtUtils;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.List;

@Component
public class JwtAuthenticationFilter implements GlobalFilter, Ordered {

    private final JwtUtils jwtUtils;

    private static final List<String> PUBLIC_ENDPOINTS = List.of(
            "/api/v1/users/login",
            "/api/v1/users/register",
            "/api/v1/products",
            "/actuator"
    );

    public JwtAuthenticationFilter(JwtUtils jwtUtils) {
        this.jwtUtils = jwtUtils;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String path = exchange.getRequest().getURI().getPath();

        // Check if path is public
        for (String publicPath : PUBLIC_ENDPOINTS) {
            if (path.startsWith(publicPath)) {
                return chain.filter(exchange);
            }
        }

        // Storefront and seller/admin forms read active categories publicly; creating/editing categories requires auth.
        if (HttpMethod.GET.equals(exchange.getRequest().getMethod()) && path.equals("/api/v1/categories")) {
            return chain.filter(exchange);
        }

        // Storefront shows store names to signed-out shoppers, so reading vendor profiles is public.
        if (HttpMethod.GET.equals(exchange.getRequest().getMethod()) && path.startsWith("/api/v1/vendors")) {
            return chain.filter(exchange);
        }

        // Anyone can browse seetu groups; joining, paying and the /admin endpoints need a token.
        if (HttpMethod.GET.equals(exchange.getRequest().getMethod()) && path.startsWith("/api/v1/seetu/groups")) {
            return chain.filter(exchange);
        }

        String authHeader = exchange.getRequest().getHeaders().getFirst(HttpHeaders.AUTHORIZATION);
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }

        String token = authHeader.substring(7);
        if (!jwtUtils.validateToken(token)) {
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            return exchange.getResponse().setComplete();
        }

        // Extract user context and propagate downstream via HTTP headers
        Long userId = jwtUtils.extractUserId(token);
        String email = jwtUtils.extractEmail(token);
        List<String> roles = jwtUtils.extractRoles(token);
        Long vendorId = jwtUtils.extractVendorId(token);

        ServerHttpRequest.Builder mutatedRequestBuilder = exchange.getRequest().mutate()
                .header("X-User-Id", userId != null ? userId.toString() : "")
                .header("X-User-Email", email != null ? email : "")
                .header("X-User-Roles", roles != null ? String.join(",", roles) : "");

        if (vendorId != null) {
            mutatedRequestBuilder.header("X-Vendor-Id", vendorId.toString());
        }

        return chain.filter(exchange.mutate().request(mutatedRequestBuilder.build()).build());
    }

    @Override
    public int getOrder() {
        return -100;
    }
}
