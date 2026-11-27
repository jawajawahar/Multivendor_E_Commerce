package com.hashnate.marketplace.common.dsa;

/**
 * Algorithm: Token Bucket Rate Limiter
 * Use-case: High-throughput API gateway and per-vendor rate limiting.
 * Avoids thread contention using lock-free / synchronized non-blocking replenishment mathematics.
 * Complexity: O(1) time and O(1) memory.
 */
public class TokenBucketRateLimiter {

    private final long capacity;
    private final double refillTokensPerSecond;
    private double availableTokens;
    private long lastRefillTimestamp;

    public TokenBucketRateLimiter(long capacity, double refillTokensPerSecond) {
        if (capacity <= 0 || refillTokensPerSecond <= 0) {
            throw new IllegalArgumentException("Capacity and refill rate must be positive");
        }
        this.capacity = capacity;
        this.refillTokensPerSecond = refillTokensPerSecond;
        this.availableTokens = capacity;
        this.lastRefillTimestamp = System.nanoTime();
    }

    public synchronized boolean tryAcquire() {
        return tryAcquire(1);
    }

    public synchronized boolean tryAcquire(long tokensToConsume) {
        refill();
        if (availableTokens >= tokensToConsume) {
            availableTokens -= tokensToConsume;
            return true;
        }
        return false;
    }

    public synchronized double getAvailableTokens() {
        refill();
        return availableTokens;
    }

    private void refill() {
        long now = System.nanoTime();
        double deltaSeconds = (now - lastRefillTimestamp) / 1_000_000_000.0;
        if (deltaSeconds > 0) {
            double tokensToAdd = deltaSeconds * refillTokensPerSecond;
            this.availableTokens = Math.min((double) capacity, this.availableTokens + tokensToAdd);
            this.lastRefillTimestamp = now;
        }
    }
}
