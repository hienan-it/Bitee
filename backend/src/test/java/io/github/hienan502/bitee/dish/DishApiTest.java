package io.github.hienan502.bitee.dish;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasItems;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
import static org.hamcrest.Matchers.oneOf;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

import io.github.hienan502.bitee.AbstractIntegrationTest;

/**
 * {@code GET /api/v1/dishes} and {@code GET /api/v1/tags} against the seeded catalogue (V2).
 * Tag ids are looked up by name so the tests do not depend on identity values.
 */
class DishApiTest extends AbstractIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    void listsAllActiveDishesOrderedByIdWithTags() throws Exception {
        Integer active = jdbc.queryForObject("SELECT count(*) FROM dish WHERE is_active", Integer.class);

        mvc.perform(get("/api/v1/dishes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(active)))
                .andExpect(jsonPath("$[0].name").value("Phở bò"))
                .andExpect(jsonPath("$[0].imageUrl").value("/images/dishes/pho-bo.webp"))
                .andExpect(jsonPath("$[0].imageCredit.author").value("pelican from Tokyo, Japan"))
                .andExpect(jsonPath("$[0].imageCredit.license").value("CC BY-SA 2.0"))
                .andExpect(jsonPath("$[0].imageCredit.licenseUrl")
                        .value("https://creativecommons.org/licenses/by-sa/2.0"))
                .andExpect(jsonPath("$[0].imageCredit.sourceUrl")
                        .value(startsWith("https://commons.wikimedia.org/wiki/File:")))
                .andExpect(jsonPath("$[0].region").value("NORTH"))
                .andExpect(jsonPath("$[0].priceLevel").value(2))
                .andExpect(jsonPath("$[0].tags[*].name",
                        containsInAnyOrder("Bữa sáng", "Món nước", "Thanh nhẹ")))
                .andExpect(jsonPath("$[0].tags[0].type").value("MEAL"));
    }

    @Test
    void placeholderImagesHaveNoCredit() throws Exception {
        mvc.perform(get("/api/v1/dishes"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.name == 'Lẩu mắm')].imageUrl")
                        .value(contains("/images/placeholder-lau-mam.jpg")))
                .andExpect(jsonPath("$[?(@.name == 'Lẩu mắm')].imageCredit").value(contains(nullValue())));
    }

    @Test
    void tagsOfTheSameTypeAreOred() throws Exception {
        mvc.perform(get("/api/v1/dishes").param("tags", tagId("Cay") + "," + tagId("Chua")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", containsInAnyOrder(namesWithAnyTag("Cay", "Chua").toArray())))
                .andExpect(jsonPath("$[*].name", hasItems("Bún bò Huế", "Canh chua cá lóc")));
    }

    @Test
    void tagTypesAreAnded() throws Exception {
        mvc.perform(get("/api/v1/dishes")
                        .param("tags", String.valueOf(tagId("Cay")))
                        .param("tags", String.valueOf(tagId("Món nước"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].name", containsInAnyOrder(namesWithBothTags("Cay", "Món nước").toArray())))
                .andExpect(jsonPath("$[*].name", hasItem("Bún bò Huế")))
                .andExpect(jsonPath("$[*].name", not(hasItem("Bánh tráng trộn"))));
    }

    @Test
    void filtersByRegionWithoutNationwideDishes() throws Exception {
        mvc.perform(get("/api/v1/dishes").param("region", "CENTRAL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", not(hasSize(0))))
                .andExpect(jsonPath("$[*].region", everyItem(is("CENTRAL"))));
    }

    @Test
    void regionsAreOredAndNationwideIsIncludedWhenAskedFor() throws Exception {
        mvc.perform(get("/api/v1/dishes").param("region", "NORTH", "NATIONWIDE"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].region", everyItem(oneOf("NORTH", "NATIONWIDE"))))
                .andExpect(jsonPath("$[*].name", hasItem("Bánh mì thịt")))
                .andExpect(jsonPath("$[*].name", hasItem("Phở bò")));
    }

    @Test
    void returnsAnEmptyListWhenNothingMatches() throws Exception {
        // "Cay" dishes are CENTRAL and SOUTH only in the seed.
        mvc.perform(get("/api/v1/dishes").param("tags", String.valueOf(tagId("Cay"))).param("region", "NORTH"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));
    }

    @Test
    void unknownTagIsRejected() throws Exception {
        mvc.perform(get("/api/v1/dishes").param("tags", tagId("Cay") + ",999999"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("UNKNOWN_TAG"))
                .andExpect(jsonPath("$.message").value("Unknown tag id(s): [999999]"));
    }

    @Test
    void nonNumericTagIsAnInvalidParameter() throws Exception {
        mvc.perform(get("/api/v1/dishes").param("tags", "abc"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PARAMETER"))
                .andExpect(jsonPath("$.message").value("Invalid value for parameter 'tags'"));
    }

    @Test
    void unknownRegionIsAnInvalidParameter() throws Exception {
        mvc.perform(get("/api/v1/dishes").param("region", "MARS"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PARAMETER"));
    }

    @Test
    void listsTagsGroupedByTypeInDisplayOrder() throws Exception {
        mvc.perform(get("/api/v1/tags"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].type", contains("MEAL", "TASTE", "STYLE")))
                .andExpect(jsonPath("$[0].tags[*].name",
                        contains("Bữa sáng", "Bữa trưa", "Bữa tối", "Ăn vặt")))
                .andExpect(jsonPath("$[0].tags[*].type", everyItem(is("MEAL"))))
                .andExpect(jsonPath("$[1].tags", hasSize(4)))
                .andExpect(jsonPath("$[2].tags", hasSize(5)))
                .andExpect(jsonPath("$[0].tags[0].id").isNumber());
    }

    @Test
    void unknownPathIsNotFound() throws Exception {
        mvc.perform(get("/api/v1/nope"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    @Test
    void wrongMethodKeepsItsStatus() throws Exception {
        mvc.perform(post("/api/v1/dishes"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.code").value("METHOD_NOT_ALLOWED"));
    }

    private long tagId(String name) {
        return jdbc.queryForObject("SELECT id FROM tag WHERE name = ?", Long.class, name);
    }

    private List<String> namesWithAnyTag(String first, String second) {
        return jdbc.queryForList("""
                SELECT DISTINCT d.name FROM dish d
                JOIN dish_tag dt ON dt.dish_id = d.id JOIN tag t ON t.id = dt.tag_id
                WHERE d.is_active AND t.name IN (?, ?)
                """, String.class, first, second);
    }

    private List<String> namesWithBothTags(String first, String second) {
        return jdbc.queryForList("""
                SELECT d.name FROM dish d
                JOIN dish_tag dt ON dt.dish_id = d.id JOIN tag t ON t.id = dt.tag_id
                WHERE d.is_active AND t.name IN (?, ?)
                GROUP BY d.name HAVING count(*) = 2
                """, String.class, first, second);
    }
}
