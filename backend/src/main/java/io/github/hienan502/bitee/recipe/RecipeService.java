package io.github.hienan502.bitee.recipe;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RecipeService {

    private final RecipeRepository recipes;

    public RecipeService(RecipeRepository recipes) {
        this.recipes = recipes;
    }

    /**
     * The recipe of a dish, active or not: a Match keeps its recipe even if the dish is retired later.
     *
     * @throws RecipeNotFoundException if the dish has no recipe or does not exist
     */
    @Transactional(readOnly = true)
    public RecipeResponse getRecipe(long dishId) {
        return recipes.findById(dishId).map(RecipeResponse::from)
                .orElseThrow(() -> new RecipeNotFoundException(dishId));
    }
}
