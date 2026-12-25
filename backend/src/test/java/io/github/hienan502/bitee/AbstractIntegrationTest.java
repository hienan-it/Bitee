package io.github.hienan502.bitee;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;

/**
 * Base class for integration tests that need the full Spring context and a real Postgres.
 *
 * <p>All subclasses share one Spring test context, so the Testcontainers Postgres is started
 * once per test run and Flyway migrations are applied to it on startup. Subclasses must not add
 * context-changing configuration (e.g. {@code @MockitoBean}, extra properties) unless they really
 * need it, because that forces a new context and a new container. {@code MockMvc} is configured
 * here for the same reason, so API tests share the context too.
 */
// Tests send many writes from one address; the rate limit has its own test (RateLimitApiTest).
@SpringBootTest(properties = {
        "bitee.rate-limit.rooms-per-minute=100000",
        "bitee.rate-limit.swipes-per-minute=100000"})
@AutoConfigureMockMvc
@Import(TestcontainersConfiguration.class)
public abstract class AbstractIntegrationTest {
}
