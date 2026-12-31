package io.github.hienan502.bitee;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Arrays;
import java.util.List;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationInfo;
import org.flywaydb.core.api.MigrationState;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Proves that every Flyway migration applies cleanly to a real Postgres and that the schema
 * from SPEC §2 exists. Hibernate's {@code ddl-auto=validate} runs as part of the same context
 * start, so a passing test also means entities (once added) match the schema.
 */
class MigrationsTest extends AbstractIntegrationTest {

    private static final List<String> EXPECTED_TABLES =
            List.of("dish", "tag", "dish_tag", "room", "room_member", "swipe",
                    "recipe", "recipe_ingredient", "recipe_step");

    @Autowired
    private Flyway flyway;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void allMigrationsAreApplied() {
        MigrationInfo[] all = flyway.info().all();

        assertThat(all).isNotEmpty();
        assertThat(flyway.info().pending()).isEmpty();
        assertThat(Arrays.stream(all).map(MigrationInfo::getState))
                .allMatch(state -> state == MigrationState.SUCCESS);
    }

    @Test
    void schemaHasAllTablesFromSpec() {
        List<String> tables = jdbc.queryForList(
                "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'",
                String.class);

        assertThat(tables).containsAll(EXPECTED_TABLES);
    }

    @Test
    void swipeIsUniquePerRoomMemberAndDish() {
        Integer count = jdbc.queryForObject("""
                SELECT count(*)
                FROM information_schema.table_constraints tc
                JOIN information_schema.key_column_usage kcu
                  ON tc.constraint_name = kcu.constraint_name
                WHERE tc.table_name = 'swipe' AND tc.constraint_type = 'UNIQUE'
                  AND kcu.column_name IN ('room_id', 'member_id', 'dish_id')
                """, Integer.class);

        assertThat(count).isEqualTo(3);
    }

}
