package io.github.hienan502.bitee.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

class RateLimiterTest {

    /** A clock the test moves by hand. */
    private static final class ManualClock extends Clock {
        private Instant now = Instant.parse("2026-12-25T00:00:00Z");

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    private final ManualClock clock = new ManualClock();
    private final RateLimiter limiter = new RateLimiter(6, clock);

    @Test
    void allowsABurstUpToTheLimitThenRefuses() {
        for (int i = 0; i < 6; i++) {
            assertThat(limiter.tryAcquire("1.2.3.4").allowed()).isTrue();
        }

        RateLimiter.Decision refused = limiter.tryAcquire("1.2.3.4");

        assertThat(refused.allowed()).isFalse();
        assertThat(refused.retryAfterSeconds()).isEqualTo(10); // 6 per minute: one token every 10 s
    }

    @Test
    void refillsEvenlyOverTheMinute() {
        for (int i = 0; i < 6; i++) {
            limiter.tryAcquire("1.2.3.4");
        }

        clock.advance(Duration.ofSeconds(9));
        assertThat(limiter.tryAcquire("1.2.3.4").retryAfterSeconds()).isEqualTo(1);

        clock.advance(Duration.ofSeconds(1));
        assertThat(limiter.tryAcquire("1.2.3.4").allowed()).isTrue();
        assertThat(limiter.tryAcquire("1.2.3.4").allowed()).isFalse();
    }

    @Test
    void countsEachClientSeparately() {
        for (int i = 0; i < 6; i++) {
            limiter.tryAcquire("1.2.3.4");
        }

        assertThat(limiter.tryAcquire("1.2.3.4").allowed()).isFalse();
        assertThat(limiter.tryAcquire("5.6.7.8").allowed()).isTrue();
    }

    @Test
    void forgetsClientsWhoseBucketIsFullAgain() {
        limiter.tryAcquire("1.2.3.4");
        limiter.tryAcquire("5.6.7.8");
        assertThat(limiter.size()).isEqualTo(2);

        clock.advance(Duration.ofSeconds(10));
        limiter.evictFull(clock.millis());

        assertThat(limiter.size()).isZero();
    }
}
