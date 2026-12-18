package io.github.hienan502.bitee;

import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;

/**
 * Base class for integration tests that need the full Spring context and a real Postgres.
 *
 * <p>All subclasses share one Spring test context, so the Testcontainers Postgres is started
 * once per test run and Flyway migrations are applied to it on startup. Subclasses must not add
 * context-changing configuration (e.g. {@code @MockitoBean}, extra properties) unless they really
 * need it, because that forces a new context and a new container.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
public abstract class AbstractIntegrationTest {
}
