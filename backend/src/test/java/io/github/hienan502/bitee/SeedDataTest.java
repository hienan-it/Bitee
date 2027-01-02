package io.github.hienan502.bitee;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Path;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Checks the seed migrations (V2, V4, V5) produces a deck that is usable for the first release:
 * enough dishes, every dish reachable through tag filters, and every image either a clearly
 * marked placeholder (SPEC §8) or a credited photo with an allowed licence (V4, ADR 011).
 */
class SeedDataTest extends AbstractIntegrationTest {

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void seedsAboutOneHundredActiveDishes() {
        // 30 from V2, 71 from V5 (ROADMAP P2-1b) and 2 home dishes from V7 (P7-2a).
        Integer active = jdbc.queryForObject(
                "SELECT count(*) FROM dish WHERE is_active", Integer.class);

        assertThat(active).isEqualTo(103);
    }

    @Test
    void onlyDishesWithoutASuitablePhotoKeepAPlaceholder() {
        // ADR 011: no Commons photo clearly shows these yet. Shrink this list as photos are found.
        List<String> placeholders = jdbc.queryForList(
                "SELECT name FROM dish WHERE image_url LIKE '/images/placeholder-%'", String.class);

        assertThat(placeholders).containsExactlyInAnyOrder("Lẩu mắm", "Phở cuốn", "Canh ngao rau ngót");
    }

    @Test
    void everyRegionHasManyDishes() {
        List<Integer> perRegion = jdbc.queryForList(
                "SELECT count(*)::int FROM dish WHERE is_active GROUP BY region", Integer.class);

        assertThat(perRegion).hasSize(4).allSatisfy(count -> assertThat(count).isGreaterThanOrEqualTo(10));
    }

    @Test
    void dishNamesAreUnique() {
        Integer duplicates = jdbc.queryForObject("""
                SELECT count(*) FROM (
                    SELECT name FROM dish GROUP BY name HAVING count(*) > 1
                ) d
                """, Integer.class);

        assertThat(duplicates).isZero();
    }

    @Test
    void everyDishHasAtLeastOneTag() {
        List<String> untagged = jdbc.queryForList("""
                SELECT d.name FROM dish d
                WHERE NOT EXISTS (SELECT 1 FROM dish_tag dt WHERE dt.dish_id = d.id)
                """, String.class);

        assertThat(untagged).isEmpty();
    }

    @Test
    void everyTagIsUsedByAtLeastOneDish() {
        List<String> unused = jdbc.queryForList("""
                SELECT t.name FROM tag t
                WHERE NOT EXISTS (SELECT 1 FROM dish_tag dt WHERE dt.tag_id = t.id)
                """, String.class);

        assertThat(unused).isEmpty();
    }

    @Test
    void everyTagTypeHasTags() {
        List<String> types = jdbc.queryForList(
                "SELECT DISTINCT type FROM tag", String.class);

        assertThat(types).containsExactlyInAnyOrder("MEAL", "TASTE", "STYLE");
    }

    @Test
    void mainRegionsAreCovered() {
        List<String> regions = jdbc.queryForList(
                "SELECT DISTINCT region FROM dish", String.class);

        assertThat(regions).contains("NORTH", "CENTRAL", "SOUTH");
    }

    @Test
    void everyImageIsAPlaceholderOrACreditedPhoto() {
        List<String> invalid = jdbc.queryForList("""
                SELECT name FROM dish
                WHERE NOT (
                    (image_url ~ '^/images/placeholder-[a-z0-9-]+\\.jpg$'
                        AND image_license IS NULL AND image_author IS NULL AND image_license_url IS NULL)
                    OR (image_url ~ '^/images/dishes/[a-z0-9-]+\\.webp$'
                        AND image_license IS NOT NULL
                        AND image_source_url LIKE 'https://commons.wikimedia.org/wiki/File:%')
                )
                """, String.class);

        assertThat(invalid).isEmpty();
    }

    @Test
    void creditedPhotosUseAnAllowedLicence() {
        // ADR 011: public domain, CC0, CC BY and CC BY-SA only; never NC or ND.
        List<String> licences = jdbc.queryForList(
                "SELECT DISTINCT image_license FROM dish WHERE image_license IS NOT NULL", String.class);

        assertThat(licences).isNotEmpty().allMatch(
                licence -> licence.matches("CC0|Public domain|CC BY(-SA)? [1-4]\\.0"), "an allowed licence");
    }

    @Test
    void attributionLicencesLinkToTheirText() {
        List<String> missingLink = jdbc.queryForList("""
                SELECT name FROM dish
                WHERE image_license LIKE 'CC BY%' AND image_license_url IS NULL
                """, String.class);

        assertThat(missingLink).isEmpty();
    }

    @Test
    void everyPhotoFileExistsInTheFrontend() {
        // Images are served by the frontend (Nginx in production, Vite in development).
        Path publicDir = Path.of("..", "frontend", "public");
        List<String> urls = jdbc.queryForList(
                "SELECT image_url FROM dish WHERE image_url LIKE '/images/dishes/%'", String.class);

        assertThat(urls).isNotEmpty().allSatisfy(url ->
                assertThat(publicDir.resolve(url.substring(1))).isRegularFile());
    }

    @Test
    void everyDishCanBeEatenOutOrCooked() {
        List<String> neither = jdbc.queryForList("""
                SELECT d.name FROM dish d
                WHERE NOT d.eat_out AND NOT EXISTS (SELECT 1 FROM recipe r WHERE r.dish_id = d.id)
                """, String.class);

        assertThat(neither).isEmpty();
    }

    @Test
    void seedsTheFirstThreeRecipes() {
        List<String> recipes = jdbc.queryForList("""
                SELECT concat_ws(' | ', d.name, r.role, d.eat_out::text,
                    (SELECT count(*) FROM recipe_ingredient i WHERE i.dish_id = r.dish_id),
                    (SELECT count(*) FROM recipe_step s WHERE s.dish_id = r.dish_id))
                FROM recipe r JOIN dish d ON d.id = r.dish_id
                """, String.class);

        assertThat(recipes).contains(
                "Thịt kho tàu | MAIN | true | 13 | 8",
                "Rau cải thìa xào tỏi | VEGETABLE | false | 9 | 7",
                "Canh ngao rau ngót | SOUP | false | 10 | 10");
    }

    @Test
    void everyRecipeHasIngredientsAndSteps() {
        List<String> incomplete = jdbc.queryForList("""
                SELECT d.name FROM recipe r JOIN dish d ON d.id = r.dish_id
                WHERE NOT EXISTS (SELECT 1 FROM recipe_ingredient i WHERE i.dish_id = r.dish_id)
                   OR NOT EXISTS (SELECT 1 FROM recipe_step s WHERE s.dish_id = r.dish_id)
                """, String.class);

        assertThat(incomplete).isEmpty();
    }

}
