package io.github.hienan502.bitee.recipe;

import java.util.List;

/**
 * @param servings number of people, as a range (both ends equal when exact)
 * @param minutes cooking time, as a range
 * @param timeNote what the time leaves out, e.g. soaking; may be {@code null}
 * @param note a tip for the whole recipe; may be {@code null}
 * @param source who wrote the recipe
 * @param sourceUrl {@code null} unless it comes from a web page
 */
public record RecipeResponse(
        long dishId,
        DishRole role,
        Range servings,
        Range minutes,
        String timeNote,
        List<IngredientResponse> ingredients,
        List<StepResponse> steps,
        String note,
        String source,
        String sourceUrl) {

    public record Range(int min, int max) {
    }

    public record IngredientResponse(String name, String amount, String note) {
    }

    public record StepResponse(String title, String instruction) {
    }

    static RecipeResponse from(Recipe recipe) {
        return new RecipeResponse(
                recipe.getDishId(),
                recipe.getRole(),
                new Range(recipe.getServingsMin(), recipe.getServingsMax()),
                new Range(recipe.getMinutesMin(), recipe.getMinutesMax()),
                recipe.getTimeNote(),
                recipe.getIngredients().stream()
                        .map(i -> new IngredientResponse(i.getName(), i.getAmount(), i.getNote()))
                        .toList(),
                recipe.getSteps().stream()
                        .map(s -> new StepResponse(s.getTitle(), s.getInstruction()))
                        .toList(),
                recipe.getNote(),
                recipe.getSource(),
                recipe.getSourceUrl());
    }
}
