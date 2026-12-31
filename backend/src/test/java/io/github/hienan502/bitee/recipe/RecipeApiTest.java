package io.github.hienan502.bitee.recipe;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import io.github.hienan502.bitee.AbstractIntegrationTest;

/** {@code GET /api/v1/dishes/{id}/recipe}. The dish and recipe are test data, rolled back after each test. */
@Transactional
class RecipeApiTest extends AbstractIntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private JdbcTemplate jdbc;

    private long dishId;

    @BeforeEach
    void insertDish() {
        dishId = jdbc.queryForObject("""
                INSERT INTO dish (name, image_url, region, price_level, eat_out)
                VALUES ('Test dish', '/images/placeholder-test.jpg', 'NATIONWIDE', 1, FALSE) RETURNING id
                """, Long.class);
    }

    @Test
    void returnsTheRecipeWithIngredientsAndStepsInOrder() throws Exception {
        insertRecipe("SOUP", 2, 3, 25, 30);
        // Inserted out of order on purpose.
        jdbc.update("""
                INSERT INTO recipe_ingredient (dish_id, position, name, amount, note) VALUES
                (?, 2, 'Second', 'một ít', NULL), (?, 1, 'First', '1,5 muỗng canh', 'tùy chọn')
                """, dishId, dishId);
        jdbc.update("""
                INSERT INTO recipe_step (dish_id, position, title, instruction) VALUES
                (?, 2, NULL, 'Then this'), (?, 1, 'Title', 'Do this')
                """, dishId, dishId);

        mvc.perform(get("/api/v1/dishes/{id}/recipe", dishId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dishId").value(dishId))
                .andExpect(jsonPath("$.role").value("SOUP"))
                .andExpect(jsonPath("$.servings.min").value(2))
                .andExpect(jsonPath("$.servings.max").value(3))
                .andExpect(jsonPath("$.minutes.min").value(25))
                .andExpect(jsonPath("$.minutes.max").value(30))
                .andExpect(jsonPath("$.timeNote").value("Test time note"))
                .andExpect(jsonPath("$.ingredients[*].name", contains("First", "Second")))
                .andExpect(jsonPath("$.ingredients[0].amount").value("1,5 muỗng canh"))
                .andExpect(jsonPath("$.ingredients[0].note").value("tùy chọn"))
                .andExpect(jsonPath("$.steps[*].instruction", contains("Do this", "Then this")))
                .andExpect(jsonPath("$.steps[0].title").value("Title"))
                .andExpect(jsonPath("$.steps[1].title").value(nullValue()))
                .andExpect(jsonPath("$.source").value("Test source"))
                .andExpect(jsonPath("$.sourceUrl").value(nullValue()));
    }

    @Test
    void aDishWithoutARecipeIsNotFound() throws Exception {
        mvc.perform(get("/api/v1/dishes/{id}/recipe", dishId))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RECIPE_NOT_FOUND"));
    }

    @Test
    void anUnknownDishIsNotFound() throws Exception {
        mvc.perform(get("/api/v1/dishes/999999/recipe"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RECIPE_NOT_FOUND"));
    }

    @Test
    void anUnknownRoleIsRejected() {
        assertThatThrownBy(() -> insertRecipe("DESSERT", 2, 3, 25, 30))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void aReversedTimeRangeIsRejected() {
        assertThatThrownBy(() -> insertRecipe("MAIN", 2, 3, 90, 75))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    private void insertRecipe(String role, int servingsMin, int servingsMax, int minutesMin, int minutesMax) {
        jdbc.update("""
                INSERT INTO recipe (dish_id, role, servings_min, servings_max, minutes_min, minutes_max,
                                    time_note, source)
                VALUES (?, ?, ?, ?, ?, ?, 'Test time note', 'Test source')
                """, dishId, role, servingsMin, servingsMax, minutesMin, minutesMax);
    }
}
