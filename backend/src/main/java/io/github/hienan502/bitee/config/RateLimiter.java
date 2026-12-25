package io.github.hienan502.bitee.config;

import java.time.Clock;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Token bucket per key (a client IP), kept in memory: {@code perMinute} requests at once, then
 * refilled evenly over a minute. One backend instance only (ADR 013). Thread-safe.
 */
public final class RateLimiter {

    private static final long MINUTE_MILLIS = 60_000;
    private static final int EVICT_EVERY = 1024;

    /** Whether the request may go on, and if not, how long to wait for the next token. */
    public record Decision(boolean allowed, long retryAfterSeconds) {
    }

    private record Bucket(double tokens, long updatedAt) {
    }

    private final int capacity;
    private final double tokensPerMilli;
    private final Clock clock;
    private final ConcurrentHashMap<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final AtomicLong calls = new AtomicLong();

    public RateLimiter(int perMinute, Clock clock) {
        if (perMinute < 1) {
            throw new IllegalArgumentException("perMinute must be at least 1");
        }
        this.capacity = perMinute;
        this.tokensPerMilli = (double) perMinute / MINUTE_MILLIS;
        this.clock = clock;
    }

    public Decision tryAcquire(String key) {
        long now = clock.millis();
        if (calls.incrementAndGet() % EVICT_EVERY == 0) {
            evictFull(now);
        }
        boolean[] allowed = new boolean[1];
        Bucket bucket = buckets.compute(key, (k, old) -> {
            double tokens = old == null ? capacity : refill(old, now);
            allowed[0] = tokens >= 1;
            return new Bucket(allowed[0] ? tokens - 1 : tokens, now);
        });
        if (allowed[0]) {
            return new Decision(true, 0);
        }
        long waitMillis = (long) Math.ceil((1 - bucket.tokens()) / tokensPerMilli);
        return new Decision(false, Math.max(1, (waitMillis + 999) / 1000));
    }

    /** Number of keys held; buckets that have refilled completely are dropped now and then. */
    int size() {
        return buckets.size();
    }

    void evictFull(long now) {
        buckets.entrySet().removeIf(e -> refill(e.getValue(), now) >= capacity);
    }

    private double refill(Bucket bucket, long now) {
        long elapsed = Math.max(0, now - bucket.updatedAt());
        return Math.min(capacity, bucket.tokens() + elapsed * tokensPerMilli);
    }
}
