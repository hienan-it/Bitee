package io.github.hienan502.bitee.config;

import java.io.IOException;
import java.time.Clock;
import java.util.regex.Pattern;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Limits the two writes a client can repeat cheaply, per client IP (ADR 013):
 * {@code POST /api/v1/rooms} and {@code POST /api/v1/rooms/{code}/swipes}, the latter sharing its
 * limit with {@code /pick}. Over the limit the
 * answer is 429 {@code RATE_LIMITED} with {@code Retry-After}, before any work is done.
 *
 * <p>The client IP is {@link HttpServletRequest#getRemoteAddr()}. Behind Nginx, Tomcat replaces
 * it with the {@code X-Forwarded-For} address that Nginx sets ({@code server.forward-headers-strategy}).
 */
@Component
@EnableConfigurationProperties(RateLimitProperties.class)
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(RateLimitFilter.class);
    private static final Pattern SWIPES = Pattern.compile("/api/v1/rooms/[^/]+/(swipes|pick)");

    private final RateLimiter rooms;
    private final RateLimiter swipes;

    public RateLimitFilter(RateLimitProperties properties, Clock clock) {
        this.rooms = new RateLimiter(properties.roomsPerMinute(), clock);
        this.swipes = new RateLimiter(properties.swipesPerMinute(), clock);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return limiterFor(request) == null;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        RateLimiter.Decision decision = limiterFor(request).tryAcquire(request.getRemoteAddr());
        if (decision.allowed()) {
            chain.doFilter(request, response);
            return;
        }
        log.debug("Rate limited {} {}", request.getMethod(), request.getRequestURI());
        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setHeader(HttpHeaders.RETRY_AFTER, Long.toString(decision.retryAfterSeconds()));
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        response.getWriter().write("{\"code\":\"RATE_LIMITED\",\"message\":\"Too many requests, retry in "
                + decision.retryAfterSeconds() + " s\"}");
    }

    private RateLimiter limiterFor(HttpServletRequest request) {
        if (!"POST".equals(request.getMethod())) {
            return null;
        }
        String path = request.getRequestURI();
        if ("/api/v1/rooms".equals(path)) {
            return rooms;
        }
        return SWIPES.matcher(path).matches() ? swipes : null;
    }
}
