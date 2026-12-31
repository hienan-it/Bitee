package io.github.hienan502.bitee.recipe;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1")
public class RecipeController {

    private final RecipeService recipeService;

    public RecipeController(RecipeService recipeService) {
        this.recipeService = recipeService;
    }

    @GetMapping("/dishes/{dishId}/recipe")
    public RecipeResponse getRecipe(@PathVariable long dishId) {
        return recipeService.getRecipe(dishId);
    }
}
