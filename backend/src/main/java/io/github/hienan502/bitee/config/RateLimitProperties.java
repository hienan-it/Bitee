package io.github.hienan502.bitee.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Per-IP limits (ADR 013). Generous on purpose: several people behind one office NAT share an IP.
 *
 * @param roomsPerMinute room creations per IP and minute
 * @param swipesPerMinute swipes per IP and minute; a deck has at most 40 cards
 */
@ConfigurationProperties("bitee.rate-limit")
public record RateLimitProperties(
        @DefaultValue("20") int roomsPerMinute,
        @DefaultValue("120") int swipesPerMinute) {
}
